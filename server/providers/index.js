// Point d'entrée unique pour appeler une IA.
// - genererMaquette(id, …)   : appelle un modèle précis.
// - generer(idOuChaine, …)    : accepte aussi une chaîne de repli, ex. "gratuit" =
//                               Gemini (palier gratuit) puis OpenRouter quand le quota est atteint.

import { appelerClaude } from './claude.js';
import { appelerGemini } from './gemini.js';
import { appelerOpenRouter } from './openrouter.js';

const geminiGratuit = (env) => (env.GEMINI_PALIER || 'gratuit') !== 'payant';

/**
 * Prix en dollars US par million de tokens (entrée / sortie), relevés en décembre 2026.
 * À revérifier sur les pages de tarifs officielles avant de se fier aux coûts affichés.
 */
export const MODELES = {
  'gemini-flash': {
    nom: 'Gemini Flash',
    fournisseur: 'gemini',
    model: (env) => env.GEMINI_MODEL || 'gemini-3.6-flash',
    // Palier gratuit : 0 $. Palier payant : 0,75 / 3,75 (lancement jusqu'au 31/12/2026), puis 1,5 / 7,5.
    prix: (env) => (geminiGratuit(env) ? { entree: 0, sortie: 0 } : { entree: 0.75, sortie: 3.75 }),
    remiseAZero: 'America/Los_Angeles', // quota quotidien remis à zéro à minuit, heure du Pacifique
  },
  'gemini-lite': {
    nom: 'Gemini Flash-Lite',
    fournisseur: 'gemini',
    // Modèle plus léger : quota gratuit séparé et souvent moins saturé.
    model: (env) => env.GEMINI_MODEL_SECOURS || 'gemini-3.1-flash-lite',
    prix: (env) => (geminiGratuit(env) ? { entree: 0, sortie: 0 } : { entree: 0.25, sortie: 1.5 }), // tarif payant à vérifier
    remiseAZero: 'America/Los_Angeles',
  },
  'openrouter-gemma': {
    nom: 'OpenRouter · Gemma 4 31B (gratuit)',
    fournisseur: 'openrouter',
    // Les modèles gratuits changent souvent : remplaçable par OPENROUTER_MODEL dans .env
    model: (env) => env.OPENROUTER_MODEL || 'google/gemma-4-31b-it:free',
    prix: () => ({ entree: 0, sortie: 0 }),
    remiseAZero: 'UTC', // quota OpenRouter compté par jour UTC
  },
  'openrouter-auto': {
    nom: 'OpenRouter · routeur gratuit',
    fournisseur: 'openrouter',
    model: () => 'openrouter/free',
    prix: () => ({ entree: 0, sortie: 0 }),
    remiseAZero: 'UTC',
  },
  'claude-haiku': {
    nom: 'Claude Haiku 5.5',
    fournisseur: 'claude',
    model: () => 'claude-haiku-5-5',
    prix: () => ({ entree: 0.1, sortie: 0.5 }),
  },
  'claude-sonnet': {
    nom: 'Claude Sonnet 5.5',
    fournisseur: 'claude',
    model: () => 'claude-sonnet-5-5',
    prix: () => ({ entree: 2, sortie: 10 }),
  },
  'claude-opus': {
    nom: 'Claude Opus 5.5',
    fournisseur: 'claude',
    model: () => 'claude-opus-5-5',
    prix: () => ({ entree: 4, sortie: 20 }),
  },
};

/** Chaînes de repli : on essaie chaque modèle dans l'ordre. */
export const CHAINES = {
  gratuit: ['gemini-flash', 'gemini-lite', 'openrouter-gemma', 'openrouter-auto'],
};

const APPELS = { claude: appelerClaude, gemini: appelerGemini, openrouter: appelerOpenRouter };
const CLES = { claude: 'ANTHROPIC_API_KEY', gemini: 'GEMINI_API_KEY', openrouter: 'OPENROUTER_API_KEY' };

export function cleDisponible(id, env) {
  if (CHAINES[id]) return CHAINES[id].some((m) => cleDisponible(m, env));
  const m = MODELES[id];
  return !!(m && env[CLES[m.fournisseur]]);
}

export function nomDe(id) {
  return MODELES[id]?.nom || (CHAINES[id] ? `Chaîne « ${id} »` : id);
}

/** Appelle un modèle précis. */
export async function genererMaquette(id, { env, imageBase64, mimeType, prompt, historique, signal }) {
  const m = MODELES[id];
  if (!m) throw new Error(`Modèle inconnu : ${id}`);
  const t0 = Date.now();
  const r = await APPELS[m.fournisseur]({
    apiKey: env[CLES[m.fournisseur]],
    model: m.model(env),
    imageBase64, mimeType, prompt, historique, signal,
  });
  const p = m.prix(env);
  const cout = (r.tokensEntree * p.entree + r.tokensSortie * p.sortie) / 1e6;
  return { ...r, ms: Date.now() - t0, cout, modele: id, nomModele: m.nom };
}

// ---------- repli automatique ----------

// Modèles dont le quota est épuisé : id -> instant (ms) à partir duquel on peut réessayer.
// Garde la mémoire tant que le processus (ou l'isolat du Worker) vit ; c'est une optimisation,
// pas une obligation : sans elle, on retenterait simplement Gemini et on rebasculerait.
const indisponibleJusqua = new Map();

function msAvantMinuit(fuseau = 'UTC') {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: fuseau, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const ecoule = ((+p.hour % 24) * 3600 + +p.minute * 60 + +p.second) * 1000;
  return 24 * 3600 * 1000 - ecoule + 60_000; // + 1 min de marge
}

function marquerIndisponible(id, err) {
  const attente = err.quotaJour ? msAvantMinuit(MODELES[id]?.remiseAZero) : 60_000; // quota/minute ou surcharge : 1 min
  indisponibleJusqua.set(id, Date.now() + attente);
}

export function etatQuotas() {
  return [...indisponibleJusqua].map(([id, t]) => ({ id, disponibleDans: Math.max(0, Math.round((t - Date.now()) / 60000)) + ' min' }));
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Serveur surchargé (5xx) : on réessaie 2 fois le même modèle (après 3 s puis 8 s) avant de basculer. */
export async function avecNouvelEssai(f, attentes = [3000, 8000]) {
  for (let i = 0; ; i++) {
    try { return await f(); } catch (err) {
      if (i >= attentes.length || !(err.status >= 500 || err.status === 408)) throw err;
      await pause(attentes[i]);
    }
  }
}

/**
 * Essaie chaque modèle de la chaîne dans l'ordre. Bascule sur le suivant en cas de quota atteint,
 * de surcharge ou de problème réseau ; s'arrête sur une erreur « réelle » (requête invalide, clé refusée).
 * @returns résultat de genererMaquette + { replis: [{modele, erreur}] }
 */
export async function generer(idOuChaine, params, { onRepli } = {}) {
  const chaine = CHAINES[idOuChaine] || [idOuChaine];
  const env = params.env;
  const replis = [];
  let derniere = null;
  for (const id of chaine) {
    if (!cleDisponible(id, env)) continue;
    if ((indisponibleJusqua.get(id) || 0) > Date.now()) {
      replis.push({ modele: id, erreur: 'quota épuisé (mémorisé), ignoré' });
      continue;
    }
    try {
      const r = await avecNouvelEssai(() => genererMaquette(id, params));
      indisponibleJusqua.delete(id);
      return { ...r, replis };
    } catch (err) {
      derniere = err;
      if (!err.repli || chaine.length === 1) throw err;
      marquerIndisponible(id, err);
      replis.push({ modele: id, erreur: err.message });
      onRepli?.(id, err);
    }
  }
  const detail = replis.map((r) => `${nomDe(r.modele)} : ${r.erreur}`).join(' | ');
  throw new Error(`Aucune IA disponible pour le moment. ${detail || derniere?.message || 'Aucune clé configurée.'}`);
}
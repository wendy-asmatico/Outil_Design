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

// ---------- mémoire des indisponibilités et compteurs du jour ----------

// id -> { jusqua (ms), jour (bool : quota quotidien), raison }
const indisponibles = new Map();
// id -> { jour: 'AAAA-MM-JJ' (dans le fuseau de remise à zéro), reussites, refus, erreurs }
const compteurs = new Map();

export function msAvantMinuit(fuseau = 'UTC') {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: fuseau, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const ecoule = ((+p.hour % 24) * 3600 + +p.minute * 60 + +p.second) * 1000;
  return 24 * 3600 * 1000 - ecoule + 60_000; // + 1 min de marge
}
const jourDans = (fuseau = 'UTC') => new Intl.DateTimeFormat('en-CA', { timeZone: fuseau }).format(new Date());

function compteur(id) {
  const j = jourDans(MODELES[id]?.remiseAZero);
  let c = compteurs.get(id);
  if (!c || c.jour !== j) { c = { jour: j, reussites: 0, refus: 0, erreurs: 0 }; compteurs.set(id, c); }
  return c;
}

function marquerIndisponible(id, err) {
  const jour = !!err.quotaJour;
  const raison = err.quota ? (jour ? 'quota du jour atteint' : 'limite par minute atteinte') : 'surchargé ou injoignable';
  const attente = jour ? msAvantMinuit(MODELES[id]?.remiseAZero) : 60_000;
  indisponibles.set(id, { jusqua: Date.now() + attente, jour, raison });
}

const infoIndispo = (id) => {
  const i = indisponibles.get(id);
  if (!i || i.jusqua <= Date.now()) { indisponibles.delete(id); return null; }
  return i;
};
const dansMinutes = (t) => Math.max(1, Math.round((t - Date.now()) / 60000));

/** État par modèle : compteurs du jour et indisponibilité éventuelle. */
export function etatQuotas() {
  return Object.keys(MODELES).map((id) => {
    const c = compteur(id);
    const i = infoIndispo(id);
    return { id, nom: MODELES[id].nom, reussites: c.reussites, refus: c.refus, erreurs: c.erreurs,
      indisponible: !!i, raison: i?.raison || '', dispoDansMin: i ? dansMinutes(i.jusqua) : 0, quotaJour: !!i?.jour };
  }).filter((x) => x.indisponible || x.reussites || x.refus || x.erreurs);
}

/** Oublie les indisponibilités mémorisées (les compteurs sont conservés). */
export function reinitialiserIndisponibilites() { indisponibles.clear(); }

/** Sauvegarde / restauration (utilisé en local pour garder l'état entre deux redémarrages). */
export function exporterEtat() {
  return { indisponibles: Object.fromEntries(indisponibles), compteurs: Object.fromEntries(compteurs) };
}
export let __etatCharge = false;
export function importerEtat(e) {
  __etatCharge = true;
  if (!e || typeof e !== 'object') return;
  for (const [id, v] of Object.entries(e.indisponibles || {})) if (v?.jusqua > Date.now()) indisponibles.set(id, v);
  for (const [id, v] of Object.entries(e.compteurs || {})) if (v?.jour) compteurs.set(id, v);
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

// ---------- repli automatique ----------

/**
 * Essaie chaque modèle de la chaîne dans l'ordre. Bascule sur le suivant en cas de quota atteint,
 * de surcharge ou de problème réseau ; s'arrête sur une erreur « réelle » (requête invalide, clé refusée).
 * Les modèles mémorisés comme indisponibles sont sautés ; si TOUS le sont, on retente quand même
 * ceux qui n'étaient bloqués que pour une minute (limite par minute, surcharge).
 * @returns résultat de genererMaquette + { replis: [{modele, erreur}] }
 */
export async function generer(idOuChaine, params, { onRepli } = {}) {
  const chaine = (CHAINES[idOuChaine] || [idOuChaine]).filter((id) => cleDisponible(id, params.env));
  const replis = [];
  let derniere = null;

  const essayer = async (id) => {
    try {
      const r = await avecNouvelEssai(() => genererMaquette(id, params));
      indisponibles.delete(id);
      compteur(id).reussites++;
      return r;
    } catch (err) {
      derniere = err;
      compteur(id)[err.quota ? 'refus' : 'erreurs']++;
      if (!err.repli || chaine.length === 1) throw err;
      marquerIndisponible(id, err);
      replis.push({ modele: id, erreur: err.message });
      onRepli?.(id, err);
      return null;
    }
  };

  const sautes = [];
  for (const id of chaine) {
    const i = infoIndispo(id);
    if (i) { sautes.push({ id, i }); continue; }
    const r = await essayer(id);
    if (r) return { ...r, replis };
  }
  // Tout était bloqué ou a échoué : on retente les blocages courts (pas les quotas du jour).
  for (const { id, i } of sautes.filter((s) => !s.i.jour)) {
    const r = await essayer(id);
    if (r) return { ...r, replis };
  }
  for (const { id, i } of sautes.filter((s) => s.i.jour)) {
    replis.push({ modele: id, erreur: `${i.raison}, de nouveau disponible dans ${dansMinutes(i.jusqua)} min` });
  }
  if (!chaine.length) throw new Error('Aucune IA configurée : ajoutez vos clés dans le fichier .env.');
  const detail = replis.map((r) => `${nomDe(r.modele)} : ${r.erreur}`).join(' | ');
  throw new Error(`Aucune IA disponible pour le moment. ${detail || derniere?.message || ''}`);
}

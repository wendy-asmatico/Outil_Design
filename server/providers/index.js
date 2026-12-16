// Point d'entrée unique pour appeler une IA. Pour changer de modèle dans toute
// l'application, il suffit de modifier MODELES ou de passer un autre identifiant.

import { appelerClaude } from './claude.js';
import { appelerGemini } from './gemini.js';

/**
 * Prix en dollars US par million de tokens (entrée / sortie), relevés en décembre 2026.
 * À revérifier sur les pages de tarifs officielles avant de se fier aux coûts affichés.
 */
export const MODELES = {
  'gemini-flash': {
    nom: 'Gemini Flash',
    fournisseur: 'gemini',
    model: (env) => env.GEMINI_MODEL || 'gemini-3.6-flash',
    prix: { entree: 0.75, sortie: 3.75 }, // tarif de lancement jusqu'au 31/12/2026, puis 1,5 / 7,5
  },
  'claude-haiku': {
    nom: 'Claude Haiku 5.5',
    fournisseur: 'claude',
    model: () => 'claude-haiku-5-5',
    prix: { entree: 0.1, sortie: 0.5 },
  },
  'claude-sonnet': {
    nom: 'Claude Sonnet 5.5',
    fournisseur: 'claude',
    model: () => 'claude-sonnet-5-5',
    prix: { entree: 2, sortie: 10 },
  },
  'claude-opus': {
    nom: 'Claude Opus 5.5',
    fournisseur: 'claude',
    model: () => 'claude-opus-5-5',
    prix: { entree: 4, sortie: 20 },
  },
};

const APPELS = { claude: appelerClaude, gemini: appelerGemini };
const CLES = { claude: 'ANTHROPIC_API_KEY', gemini: 'GEMINI_API_KEY' };

export function cleDisponible(id, env) {
  const m = MODELES[id];
  return !!(m && env[CLES[m.fournisseur]]);
}

/**
 * Génère une maquette.
 * @returns {Promise<{texte, tokensEntree, tokensSortie, tronque, ms, cout}>}
 */
export async function genererMaquette(id, { env, imageBase64, mimeType, prompt, historique, signal }) {
  const m = MODELES[id];
  if (!m) throw new Error(`Modèle inconnu : ${id}`);
  const t0 = Date.now();
  const r = await APPELS[m.fournisseur]({
    apiKey: env[CLES[m.fournisseur]],
    model: m.model(env),
    imageBase64, mimeType, prompt, historique, signal,
  });
  const cout = (r.tokensEntree * m.prix.entree + r.tokensSortie * m.prix.sortie) / 1e6;
  return { ...r, ms: Date.now() - t0, cout };
}

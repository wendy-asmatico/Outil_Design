// Suivi des quotas gratuits : requêtes utilisées aujourd'hui (comptées par l'outil) et estimation
// de ce qu'il reste. Les fournisseurs ne publient pas le « reste » par clé : c'est une estimation
// à partir des limites connues, à ajuster dans .env (QUOTA_GEMINI_FLASH, QUOTA_GEMINI_LITE, QUOTA_OPENROUTER).

import { etatQuotas, cleDisponible, msAvantMinuit, MODELES } from './providers/index.js';

const GROUPES = [
  {
    id: 'gemini-flash', nom: 'Gemini Flash', modeles: ['gemini-flash'], fuseau: 'America/Los_Angeles',
    limite: (env) => +env.QUOTA_GEMINI_FLASH || 20,
    source: 'Estimation : vérifiez votre limite exacte dans Google AI Studio, page « Rate limit ».',
    lien: 'https://aistudio.google.com/rate-limit',
  },
  {
    id: 'gemini-lite', nom: 'Gemini Flash-Lite', modeles: ['gemini-lite'], fuseau: 'America/Los_Angeles',
    limite: (env) => +env.QUOTA_GEMINI_LITE || 20,
    source: 'Estimation : quota séparé de Gemini Flash, à vérifier dans Google AI Studio.',
    lien: 'https://aistudio.google.com/rate-limit',
  },
  {
    id: 'openrouter', nom: 'OpenRouter (modèles gratuits)', modeles: ['openrouter-gemma', 'openrouter-auto'], fuseau: 'UTC',
    limite: (env) => +env.QUOTA_OPENROUTER || 50,
    source: '50 requêtes par jour partagées entre tous les modèles gratuits, sans crédit acheté.',
    lien: 'https://openrouter.ai/activity',
  },
];

export function traiterQuotas(env = {}) {
  const etats = Object.fromEntries(etatQuotas().map((e) => [e.id, e]));
  const groupes = GROUPES.filter((g) => g.modeles.some((m) => cleDisponible(m, env))).map((g) => {
    const es = g.modeles.map((m) => etats[m]).filter(Boolean);
    const utilises = es.reduce((s, e) => s + e.reussites, 0);
    const refus = es.reduce((s, e) => s + e.refus, 0);
    const limite = g.limite(env);
    const indispo = es.find((e) => e.indisponible);
    return {
      id: g.id, nom: g.nom, utilises, refus, limite,
      restant: indispo?.quotaJour ? 0 : Math.max(0, limite - utilises),
      indisponible: !!indispo, raison: indispo?.raison || '', dispoDansMin: indispo?.dispoDansMin || 0,
      remiseDansMin: Math.round(msAvantMinuit(g.fuseau) / 60000),
      modele: g.modeles.map((m) => MODELES[m]?.model?.(env)).filter(Boolean).join(', '),
      source: g.source, lien: g.lien,
    };
  });
  const restantTotal = groupes.reduce((s, g) => s + g.restant, 0);
  return {
    status: 200,
    corps: { simulation: env.SIMULATION === '1', groupes, restantTotal, mesure: 'Requêtes comptées par cet outil sur cet ordinateur.' },
  };
}

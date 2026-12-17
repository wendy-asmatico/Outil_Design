// Connecteur OpenRouter (API compatible OpenAI) — donne accès à des modèles gratuits (suffixe :free).

import { erreurHttp, erreurReseau } from './erreurs.js';

const URL = 'https://openrouter.ai/api/v1/chat/completions';

/** Même signature que appelerClaude / appelerGemini. */
export async function appelerOpenRouter({ apiKey, model, imageBase64, mimeType, prompt, historique = [], maxTokens = 16000, signal }) {
  if (!apiKey) throw new Error('OPENROUTER_API_KEY manquante');
  const messages = [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
      ],
    },
    ...historique.map((m) => ({ role: m.role, content: m.texte })),
  ];
  const rep = await fetch(URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`,
      'X-Title': 'Outil Design (interne)',
    },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
    signal,
  }).catch((e) => { throw erreurReseau('OpenRouter', e); });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw erreurHttp('OpenRouter', rep.status, data?.error?.message || rep.statusText);
  // OpenRouter peut renvoyer une erreur du fournisseur avec un statut 200.
  if (data.error) throw erreurHttp('OpenRouter', data.error.code || 502, data.error.message);
  const choix = data.choices?.[0];
  return {
    texte: choix?.message?.content || '',
    tokensEntree: data.usage?.prompt_tokens ?? 0,
    tokensSortie: data.usage?.completion_tokens ?? 0,
    tronque: choix?.finish_reason === 'length',
    modeleReel: data.model || model, // utile avec le routeur openrouter/free
  };
}

// Connecteur Gemini (Google) — appel direct à l'API REST, sans SDK.

import { erreurHttp, erreurReseau } from './erreurs.js';

const base = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

/** Même signature que appelerClaude. */
export async function appelerGemini({ apiKey, model, imageBase64, mimeType, prompt, historique = [], maxTokens = 16000, signal }) {
  if (!apiKey) throw new Error('GEMINI_API_KEY manquante');
  const contents = [
    { role: 'user', parts: [{ inline_data: { mime_type: mimeType, data: imageBase64 } }, { text: prompt }] },
    ...historique.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.texte }] })),
  ];
  const rep = await fetch(base(model), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: maxTokens } }),
    signal,
  }).catch((e) => { throw erreurReseau('Gemini', e); });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw erreurHttp('Gemini', rep.status, data?.error?.message || rep.statusText, JSON.stringify(data?.error?.details || ''));
  const cand = data.candidates?.[0];
  const texte = (cand?.content?.parts || []).map((p) => p.text || '').join('');
  const u = data.usageMetadata || {};
  return {
    texte,
    tokensEntree: u.promptTokenCount ?? 0,
    // Les tokens de réflexion (thoughts) sont facturés comme de la sortie.
    tokensSortie: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0),
    tronque: cand?.finishReason === 'MAX_TOKENS',
  };
}

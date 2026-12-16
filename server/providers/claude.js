// Connecteur Claude (Anthropic) — appel direct à l'API REST, sans SDK,
// pour fonctionner aussi bien dans Node que dans un Cloudflare Worker.

const URL = 'https://api.anthropic.com/v1/messages';

/**
 * @param {object} p
 * @param {string} p.apiKey
 * @param {string} p.model        ex. "claude-sonnet-5-5"
 * @param {string} p.imageBase64  image sans préfixe data:
 * @param {string} p.mimeType     "image/jpeg" | "image/png" | "image/webp"
 * @param {string} p.prompt
 * @param {Array}  [p.historique] pour un ajustement : [{role:'assistant', texte}, {role:'user', texte}]
 */
export async function appelerClaude({ apiKey, model, imageBase64, mimeType, prompt, historique = [], maxTokens = 16000, signal }) {
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY manquante');
  const messages = [
    {
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: mimeType, data: imageBase64 } },
        { type: 'text', text: prompt },
      ],
    },
    ...historique.map((m) => ({ role: m.role, content: m.texte })),
  ];
  const rep = await fetch(URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model, max_tokens: maxTokens, messages }),
    signal,
  }).catch((e) => {
    if (e.name === 'TimeoutError' || e.name === 'AbortError') throw new Error('Claude : délai dépassé');
    throw new Error(`Claude : connexion impossible (${e.cause?.code || e.message})`);
  });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw new Error(`Claude ${rep.status} : ${data?.error?.message || rep.statusText}`);
  const texte = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  return {
    texte,
    tokensEntree: data.usage?.input_tokens ?? 0,
    tokensSortie: data.usage?.output_tokens ?? 0,
    tronque: data.stop_reason === 'max_tokens',
  };
}

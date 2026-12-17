// Appel de l'API /api/generate (servie par Vite en développement, par Cloudflare en production).

export async function genererStyle({ photo, options, style, ajustement, htmlPrecedent, signal }) {
  const rep = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      imageBase64: photo.base64,
      mimeType: photo.mimeType,
      style,
      palette: options.palette,
      typeSite: options.typeSite,
      ambiances: options.ambiances,
      brief: options.brief,
      ajustement,
      htmlPrecedent,
    }),
    signal,
  });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw new Error(data.erreur || `Erreur ${rep.status}`);
  return data;
}

/** Suivi des quotas gratuits. */
export async function lireQuotas() {
  const rep = await fetch('/api/quotas');
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw new Error(data.erreur || `Erreur ${rep.status}`);
  return data;
}

/** Oublie les IA mémorisées comme indisponibles. */
export async function reinitialiserQuotas() {
  const rep = await fetch('/api/quotas/reinitialiser', { method: 'POST' });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw new Error(data.erreur || `Erreur ${rep.status}`);
  return data;
}

// Fonction Cloudflare Pages : GET /api/quotas.
// Attention : sans stockage KV, les compteurs ne survivent pas d'une requête à l'autre en production
// (chaque isolat a sa propre mémoire). À brancher sur Cloudflare KV au chantier C.

import { traiterQuotas } from '../../server/quotas.js';

export function onRequestGet({ env }) {
  const { status, corps } = traiterQuotas(env);
  return Response.json(corps, { status });
}

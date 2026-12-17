// Fonction Cloudflare Pages : POST /api/generate (utilisée en production, chantier C).
// Les clés d'API sont définies dans le tableau de bord Cloudflare (variables d'environnement),
// jamais dans le code.

import { traiterGeneration } from '../../server/generer.js';

export async function onRequestPost({ request, env }) {
  const donnees = await request.json().catch(() => null);
  const { status, corps } = await traiterGeneration(donnees, env);
  return Response.json(corps, { status });
}

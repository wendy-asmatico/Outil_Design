// Traitement commun d'une demande de maquette.
// Utilisé par l'API locale (vite.config.js, en développement) et par la fonction
// Cloudflare (functions/api/generate.js, en production). Aucune dépendance à Node.

import { construirePrompt, promptAjustement, STYLES, TYPES_SITE, AMBIANCES } from '../src/utils/prompts.js';
import { nettoyerHtml } from '../src/utils/sanitize.js';
import { generer } from './providers/index.js';

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
const TAILLE_MAX_IMAGE = 7_000_000; // caractères base64 (~5 Mo)
const err = (status, erreur) => ({ status, corps: { erreur } });

/**
 * @param {object} d   corps JSON reçu du navigateur
 * @param {object} env variables d'environnement (clés d'API, SIMULATION, CHAINE_IA…)
 * @returns {Promise<{status:number, corps:object}>}
 */
export async function traiterGeneration(d, env = {}) {
  if (!d || typeof d !== 'object') return err(400, 'Requête invalide.');
  const { imageBase64, mimeType, style } = d;
  if (!STYLES[style]) return err(400, `Style inconnu : ${style}`);
  if (typeof imageBase64 !== 'string' || !imageBase64 || imageBase64.length > TAILLE_MAX_IMAGE) return err(400, 'Image manquante ou trop lourde.');
  if (!TYPES_IMAGE.includes(mimeType)) return err(400, 'Format d\'image non accepté (JPEG, PNG ou WebP).');

  const palette = (Array.isArray(d.palette) ? d.palette : []).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 5);
  const ambiances = (Array.isArray(d.ambiances) ? d.ambiances : []).filter((a) => AMBIANCES.includes(a)).slice(0, 4);
  const typeSite = TYPES_SITE.some((t) => t.id === d.typeSite) ? d.typeSite : '';
  const brief = typeof d.brief === 'string' ? d.brief.slice(0, 1500) : '';
  const ajustement = typeof d.ajustement === 'string' ? d.ajustement.trim().slice(0, 500) : '';
  const htmlPrecedent = typeof d.htmlPrecedent === 'string' ? d.htmlPrecedent.slice(0, 300_000) : '';
  if (ajustement && !htmlPrecedent) return err(400, 'Ajustement impossible sans la maquette précédente.');

  if (env.SIMULATION === '1') return simulation({ style, palette, typeSite, ambiances, ajustement });

  const prompt = construirePrompt({ style, palette, brief, typeSite, ambiances });
  const historique = ajustement
    ? [{ role: 'assistant', texte: htmlPrecedent }, { role: 'user', texte: promptAjustement(ajustement) }]
    : [];
  try {
    const r = await generer(env.CHAINE_IA || 'gratuit', {
      env, imageBase64, mimeType, prompt, historique, signal: AbortSignal.timeout(150_000),
    });
    const html = nettoyerHtml(r.texte, palette);
    if (!html) return err(502, 'L\'IA n\'a pas renvoyé de page exploitable. Réessayez ce style.');
    return {
      status: 200,
      corps: { html, modele: r.modele, nomModele: r.nomModele, ms: r.ms, tronque: !!r.tronque, replis: (r.replis || []).map((x) => x.modele) },
    };
  } catch (e) {
    const indispo = /Aucune IA disponible|quota/i.test(e.message);
    return err(indispo ? 503 : 502, e.message);
  }
}

// ---------- mode simulation (SIMULATION=1) : aucune IA appelée ----------
async function simulation({ style, palette, typeSite, ambiances, ajustement }) {
  await new Promise((r) => setTimeout(r, 2500 + Math.random() * 4000));
  const [c1, c2] = [palette[0] || '#1f3a5f', palette[1] || '#f2b134'];
  const nom = STYLES[style].nom;
  const sombre = style === 'original';
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=${style === 'alternatif' ? 'Fraunces:wght@600' : 'Inter:wght@400;800'}&display=swap" rel="stylesheet">
<style>body{margin:0;font-family:${style === 'alternatif' ? 'Fraunces,serif' : 'Inter,sans-serif'};background:${sombre ? '#111' : '#fff'};color:${sombre ? '#fff' : '#1a1a1a'}}
header{display:flex;justify-content:space-between;align-items:center;padding:20px 48px;border-bottom:1px solid #8883}
.hero{padding:96px 48px;background:linear-gradient(135deg,${c1},${c2});color:#fff}.hero h1{font-size:${sombre ? 88 : 56}px;margin:0 0 12px}
.cartes{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;padding:64px 48px}.carte{border:1px solid #8884;border-radius:16px;padding:28px}
.prix{font-size:32px;font-weight:800;color:${c1}}footer{padding:32px 48px;opacity:.6}</style></head>
<body><header><b>Maquette simulée</b><nav>Accueil · Offres · Contact</nav></header>
<section class="hero"><h1>Style ${nom}</h1><p>Simulation sans IA${typeSite ? ' · ' + typeSite : ''}${ambiances.length ? ' · ' + ambiances.join(', ') : ''}${ajustement ? ' · ajusté : ' + ajustement.replace(/</g, '&lt;') : ''}</p></section>
<section class="cartes">${[1, 2, 3].map((i) => `<div class="carte"><h3>Forfait ${i}</h3><p>Avantage A · Avantage B · Avantage C</p><div class="prix">${i * 10} €</div></div>`).join('')}</section>
<footer>Pied de page simulé</footer></body></html>`;
  return { status: 200, corps: { html, modele: 'simulation', nomModele: 'Simulation', ms: 3000, tronque: false, replis: [] } };
}

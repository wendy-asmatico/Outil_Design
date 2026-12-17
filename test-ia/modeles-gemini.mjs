#!/usr/bin/env node
// Liste les modèles Gemini utilisables avec votre clé (ceux qui acceptent generateContent).
// Lancement : npm run gemini:modeles

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
let cle = process.env.GEMINI_API_KEY;
const fichier = join(racine, '.env');
if (!cle && existsSync(fichier)) {
  const m = readFileSync(fichier, 'utf8').match(/^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$/m);
  cle = m?.[1]?.replace(/^["']|["']$/g, '');
}
if (!cle) { console.error('✗ GEMINI_API_KEY introuvable dans .env'); process.exit(1); }

const rep = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
  headers: { 'x-goog-api-key': cle },
});
const data = await rep.json().catch(() => ({}));
if (!rep.ok) { console.error(`✗ Gemini ${rep.status} : ${data?.error?.message || rep.statusText}`); process.exit(1); }

const modeles = (data.models || [])
  .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
  .map((m) => ({ id: m.name.replace('models/', ''), nom: m.displayName, sortieMax: m.outputTokenLimit }))
  .filter((m) => /flash|pro/i.test(m.id) && !/image|tts|audio|live|embedding/i.test(m.id));

console.log('\nModèles Gemini disponibles avec votre clé (texte + image en entrée) :\n');
console.table(modeles);
console.log('\nPour en choisir un, ajoutez dans .env :  GEMINI_MODEL=<id>   (ex. un « flash » ou « flash-lite »)\n');
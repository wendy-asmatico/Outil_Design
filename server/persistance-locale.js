// Garde l'état des quotas entre deux lancements, en local uniquement (fichier .quotas-locaux.json,
// ignoré par Git). Partagé par l'interface (npm run dev) et le test (npm run test:ia).
// En production (Cloudflare), il faudra un stockage KV : voir chantier C.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FICHIER = join(dirname(fileURLToPath(import.meta.url)), '..', '.quotas-locaux.json');

export function chargerEtat(providers) {
  try { if (existsSync(FICHIER)) providers.importerEtat(JSON.parse(readFileSync(FICHIER, 'utf8'))); } catch { /* fichier abîmé : on repart de zéro */ }
}
export function sauverEtat(providers) {
  try { writeFileSync(FICHIER, JSON.stringify(providers.exporterEtat(), null, 2)); } catch { /* sans gravité */ }
}

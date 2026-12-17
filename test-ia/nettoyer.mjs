#!/usr/bin/env node
// Supprime les anciens dossiers de test-ia/resultats/.
//   npm run test:ia:nettoyer            -> garde les 3 plus récents
//   npm run test:ia:nettoyer -- --tout  -> vide tout
// Utilisé aussi automatiquement par compare.mjs (garde les 10 plus récents).

import { readdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DOSSIER_RESULTATS = join(dirname(fileURLToPath(import.meta.url)), 'resultats');

/** Garde les `garder` dossiers les plus récents et supprime les autres. Renvoie le nombre supprimé. */
export function nettoyerResultats(garder = 10) {
  if (!existsSync(DOSSIER_RESULTATS)) return 0;
  const dossiers = readdirSync(DOSSIER_RESULTATS)
    .map((nom) => join(DOSSIER_RESULTATS, nom))
    .filter((chemin) => statSync(chemin).isDirectory())
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs); // plus récents d'abord
  const aSupprimer = dossiers.slice(Math.max(0, garder));
  for (const d of aSupprimer) rmSync(d, { recursive: true, force: true });
  return aSupprimer.length;
}

// Lancement direct en ligne de commande
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const tout = process.argv.includes('--tout');
  const n = nettoyerResultats(tout ? 0 : 3);
  console.log(n ? `✓ ${n} dossier(s) de résultats supprimé(s)${tout ? '' : ' (les 3 plus récents sont gardés)'}.` : 'Rien à supprimer.');
}
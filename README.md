# Outil Design — Sketch-to-UI

Outil interne : on envoie la photo d'un croquis papier, l'IA propose 3 maquettes de page d'accueil
(**Classique**, **Alternatif**, **Original**), affichées en HTML dans des cadres isolés.

Voir le cahier des charges V2 pour le détail du projet.

## Avancement

- [x] **Chantier A — Test comparatif des IA** (ce dépôt, dossier `test-ia/`)
- [ ] Chantier B — Interface (Vite + React)
- [ ] Chantier C — Déploiement (Cloudflare Pages + Workers + Access)

## Structure

```
src/utils/prompts.js      # prompt de base, palette, 3 styles, ajustement (partagé test + appli)
src/utils/sanitize.js     # extraction du HTML + garde-fou images externes
server/providers/         # connecteurs Claude et Gemini, même interface, prix par modèle
test-ia/compare.mjs       # script du test comparatif à l'aveugle
test-ia/croquis/          # vos photos de croquis (ignoré par Git)
test-ia/resultats/        # maquettes générées + page de notation (ignoré par Git)
```

## Lancer le test comparatif (chantier A)

Prérequis : Node.js 18 ou plus récent.

```bash
npm install                      # installe sharp (redimensionnement des photos)
npm run test:ia:simulation       # vérification sans clé ni coût : génère des maquettes factices
```

Puis, pour le vrai test :

1. Copiez `.env.example` en `.env` et collez vos clés :
   - `ANTHROPIC_API_KEY` : Console Claude (platform.claude.com)
   - `GEMINI_API_KEY` : Google AI Studio (aistudio.google.com)
   - Vérifiez dans Google AI Studio le nom exact du modèle Gemini Flash et ajustez `GEMINI_MODEL` si besoin.
2. Déposez 5 à 10 photos de vrais croquis dans `test-ia/croquis/` (JPEG, PNG ou WebP ; convertissez les HEIC).
3. Lancez :

```bash
npm run test:ia                                      # style Classique, 3 modèles
npm run test:ia -- --styles tous                     # les 3 styles
npm run test:ia -- --modeles gemini-flash,claude-haiku
npm run test:ia -- --palette "#1f3a5f,#f2b134" --brief "site d'une boulangerie"
```

4. Ouvrez `test-ia/resultats/<date>/comparaison.html` dans votre navigateur, notez chaque maquette
   (fidélité et design, de 1 à 5) **sans regarder les modèles**, puis cliquez sur « Révéler les modèles »
   pour voir le bilan : notes moyennes, temps moyen et coût par croquis.

Modèles disponibles : `gemini-flash`, `claude-haiku`, `claude-sonnet`, `claude-opus`.
Un modèle dont la clé est absente est simplement ignoré.

### Coût du test

Ordre de grandeur pour 10 croquis, style Classique, 3 modèles (30 maquettes) : environ 1 $ au total
(surtout Claude Sonnet). Avec `--styles tous`, multipliez par 3. Les coûts affichés sont calculés à partir
des tokens réellement consommés et des prix de `server/providers/index.js` (à revérifier sur les pages
de tarifs officielles) ; la console de chaque fournisseur reste la référence.

## Sécurité

- Les clés restent dans `.env`, ignoré par Git. Ne les mettez jamais dans le code ni dans le front-end.
- Les croquis et résultats sont ignorés par Git, car ils peuvent concerner des projets clients.
- Palier gratuit de Gemini : Google peut utiliser les données envoyées pour améliorer ses produits.
  Pour des croquis de clients, préférez le palier payant.

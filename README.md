# Outil Design — Sketch-to-UI

Outil interne : on envoie la photo d'un croquis papier, l'IA propose 3 maquettes de page d'accueil
(**Classique**, **Alternatif**, **Original**), affichées en HTML dans des cadres isolés.

Voir le cahier des charges V2 pour le détail du projet.

## Avancement

- [x] **Chantier A — Test comparatif des IA** (dossier `test-ia/`), solution 100 % gratuite avec bascule Gemini → OpenRouter
- [x] **Chantier B — Interface** (Vite + React) : `npm run dev`
- [ ] Chantier C — Déploiement (Cloudflare Pages + Workers + Access)

## Lancer l'interface (chantier B)

```bash
npm install                 # une seule fois (React, Vite…)
npm run dev                 # ouvre http://localhost:5173 avec les vraies IA (clés du .env)
npm run dev:simulation      # même interface, sans IA ni quota (maquettes factices)
```

Dans l'interface : importez la photo du croquis (glisser-déposer, clic ou Cmd + V), choisissez le type de site,
l'ambiance, les couleurs et le brief : **ces choix sont ajoutés au prompt envoyé à l'IA**. Cliquez sur
« Forger » : chaque style choisi coûte 1 requête. Ensuite : onglets par style, tailles d'écran, ajustement par
consigne écrite, « Refaire ce style », copie ou téléchargement du HTML.

Pages de l'interface (menu en haut) :
- **La Forge** : l'outil. « Retoucher la photo » permet de recadrer, redresser, éclaircir et contraster la photo avant l'envoi.
- **Guide du croquis** : les conventions que l'IA reconnaît et les règles d'un bon wireframe.
- **Quotas** : requêtes gratuites utilisées et restantes aujourd'hui, IA bloquées et heure de remise à zéro.
  L'indicateur en haut à droite résume le nombre de requêtes restantes. Les limites sont des estimations,
  réglables dans `.env` (`QUOTA_GEMINI_FLASH`, `QUOTA_GEMINI_LITE`, `QUOTA_OPENROUTER`). Les compteurs sont gardés
  dans `.quotas-locaux.json` (ignoré par Git), partagé entre l'interface et `npm run test:ia`.

Les trois styles partent à 1,5 s d'intervalle pour ne pas déclencher les limites « par minute » des paliers gratuits.

L'API `/api/generate` est servie par Vite en développement (`vite.config.js`) et par une fonction Cloudflare
en production (`functions/api/generate.js`) ; les deux utilisent le même code (`server/generer.js`).
Les clés restent côté serveur, jamais dans le navigateur.

## Structure

```
index.html, src/main.jsx  # point d'entrée de l'interface
src/App.jsx               # état de l'appli : photo, options, 3 générations en parallèle
src/pages/                # Forge (l'outil), Guide (bon croquis), Quotas (suivi)
src/components/           # ImageUploader, PhotoEditor, OptionsPanel, PalettePicker, ForgeLoader (animation), PreviewGallery
src/useQuotas.js          # lecture régulière de /api/quotas (indicateur en haut)
server/quotas.js          # calcul des quotas restants (estimation)
server/persistance-locale.js # sauvegarde locale des compteurs (.quotas-locaux.json)
src/utils/imageProcessor.js # préparation de la photo (Canvas, couleurs conservées)
src/utils/api.js          # appel de /api/generate
server/generer.js         # traitement d'une demande (validation, prompt, chaîne d'IA, nettoyage)
functions/api/generate.js # fonction Cloudflare (production)
vite.config.js            # serveur de dev + API locale
src/utils/prompts.js      # prompt de base, palette, 3 styles, type de site, ambiances, ajustement
src/utils/sanitize.js     # extraction du HTML + garde-fou images externes
server/providers/         # connecteurs Gemini, OpenRouter, Claude (même interface) + chaîne de repli
test-ia/compare.mjs       # script du test comparatif à l'aveugle
test-ia/test-repli.mjs    # vérification hors ligne de la bascule Gemini -> OpenRouter
test-ia/nettoyer.mjs      # suppression des anciens résultats
test-ia/croquis/          # vos photos de croquis (ignoré par Git)
test-ia/resultats/        # maquettes générées + page de notation (ignoré par Git)
```

## Solution gratuite : Gemini, puis OpenRouter en secours

L'outil utilise par défaut uniquement des IA gratuites, dans cet ordre (chaîne `gratuit`) :

1. **Gemini Flash** (palier gratuit de Google AI Studio)
2. **Gemini Flash-Lite**, plus léger, avec son propre quota gratuit (`GEMINI_MODEL_SECOURS`)
3. **Gemma 4 31B** via OpenRouter (modèle `:free`), dès que le quota Gemini est atteint
4. **Routeur gratuit d'OpenRouter** (`openrouter/free`), si Gemma est lui aussi saturé ou retiré

La bascule est automatique : en cas de quota atteint, de surcharge ou de problème réseau, l'IA suivante prend
le relais. Un quota **quotidien** épuisé est mémorisé jusqu'à sa remise à zéro (minuit heure du Pacifique pour
Gemini, minuit UTC pour OpenRouter) pour ne pas perdre de temps à le retenter. Une vraie erreur (clé refusée,
requête invalide) ne déclenche pas de bascule, pour ne pas masquer un problème de configuration.

Limites à connaître :
- Gemini gratuit : quotas par jour fixés par Google et parfois réduits sans préavis (voir vos chiffres dans AI Studio).
  Sur ce palier, Google peut utiliser les données envoyées pour améliorer ses produits : évitez les croquis clients confidentiels.
- OpenRouter gratuit : 50 requêtes par jour et 20 par minute (tous modèles `:free` confondus).
- Les modèles gratuits d'OpenRouter changent souvent : si Gemma disparaît (erreur « unavailable for free »), changez `OPENROUTER_MODEL` dans `.env`
  (choisir un modèle `:free` qui accepte les images, sur openrouter.ai/models).

Voir les modèles Gemini disponibles avec votre clé : `npm run gemini:modeles`.

Vérifier la bascule sans aucun appel réel :

```bash
npm run test:repli
```

## Lancer le test comparatif (chantier A)

Prérequis : Node.js 18 ou plus récent.

```bash
npm install                      # installe sharp (redimensionnement des photos)
npm run test:ia:simulation       # vérification sans clé ni coût : génère des maquettes factices
```

Puis, pour le vrai test :

1. Copiez `.env.example` en `.env` et collez vos clés gratuites :
   - `GEMINI_API_KEY` : Google AI Studio (aistudio.google.com) > Get API key
   - `OPENROUTER_API_KEY` : openrouter.ai > Keys > Create Key
   - Vérifiez dans Google AI Studio le nom exact du modèle Gemini Flash et ajustez `GEMINI_MODEL` si besoin.
2. Déposez 5 à 10 photos de vrais croquis dans `test-ia/croquis/` (JPEG, PNG ou WebP ; convertissez les HEIC).
3. Lancez :

```bash
npm run test:ia                                      # compare Gemini et Gemma (OpenRouter), style Classique
npm run test:ia -- --modeles gratuit                 # utilise la chaîne avec bascule, comme l'appli
npm run test:ia -- --styles tous                     # les 3 styles (3 fois plus de requêtes)
npm run test:ia -- --palette "#1f3a5f,#f2b134" --brief "site d'une boulangerie"
```

4. La page de notation s'ouvre automatiquement dans votre navigateur à la fin du test
   (sinon : `test-ia/resultats/<date>/comparaison.html`). Notez chaque maquette
   (fidélité et design, de 1 à 5) **sans regarder les modèles**, puis cliquez sur « Révéler les modèles ».

Modèles et chaînes disponibles : `gemini-flash`, `gemini-lite`, `openrouter-gemma`, `openrouter-auto`, `gratuit`
(chaîne avec bascule) et, en option payante, `claude-haiku`, `claude-sonnet`, `claude-opus`.
Un modèle dont la clé est absente est simplement ignoré.

Nettoyage : chaque test crée un dossier daté dans `test-ia/resultats/`. Seuls les 10 plus récents sont gardés
automatiquement. Pour faire le ménage à la main :

```bash
npm run test:ia:nettoyer            # garde les 3 plus récents
npm run test:ia:nettoyer -- --tout  # vide tout
```

Attention aux quotas pendant le test : 10 croquis × 2 modèles × 1 style = 10 requêtes par IA.
Avec `--styles tous`, comptez 30 requêtes par IA, ce qui peut dépasser le quota gratuit du jour.

## Sécurité

- Les clés restent dans `.env`, ignoré par Git. Ne les mettez jamais dans le code ni dans le front-end.
- Les croquis et résultats sont ignorés par Git, car ils peuvent concerner des projets clients.
- Paliers gratuits : les données envoyées peuvent être utilisées par les fournisseurs. N'y envoyez pas
  de croquis clients confidentiels.

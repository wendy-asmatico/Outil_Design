// Prompts partagés : utilisés par le test comparatif (test-ia/) et, plus tard,
// par la fonction serveur de l'application. Un seul endroit à modifier.

export const BASE_PROMPT = `Tu es un développeur front-end expert et un designer UI/UX senior, spécialisé
dans la conversion de croquis papier en pages web modernes.

MISSION : analyse la photo du croquis et génère une page d'accueil complète et
responsive en HTML5 et Tailwind CSS.

LECTURE DU CROQUIS :
1. Ignore les plis, ombres, reflets, ratures et traits hésitants.
2. Lis toutes les annotations manuscrites et reprends-les fidèlement (titres,
   boutons, menus). Les traits ou faux-textes deviennent un texte réaliste en
   français, adapté au sujet. Jamais de lorem ipsum.
3. Conventions : rectangle barré d'une croix = image ; zone hachurée = image de
   fond ou bannière visuelle (ne dessine jamais de hachures) ; petit rectangle =
   bouton ou champ ; rectangle arrondi avec loupe = barre de recherche ; petites
   icônes dessinées (silhouette, panier, cœur…) = icônes de navigation ;
   colonnes de cartes = grille de cartes ; prix ou chiffres écrits = à reprendre.
   Si la photo montre un écran ou un fond autour de la feuille, ignore-le.
4. Les zones coloriées ou annotées en couleur sont des indications de couleur.
5. Respecte l'ordre vertical et horizontal des blocs du croquis.

EXIGENCES DE QUALITÉ (pour tous les styles) :
- Le résultat doit ressembler à un site réalisé par une agence, prêt à être
  montré à un client : jamais une page « par défaut » grise et plate.
- Typographie choisie : au moins une police Google Fonts adaptée au sujet
  (via <link>), titres grands et affirmés, hiérarchie nette.
- Une vraie identité de couleur, cohérente avec le sujet et la palette.
- La bannière principale est soignée : fond travaillé (dégradé, formes,
  illustration SVG en rapport avec le sujet), titre accrocheur, sous-titre,
  bouton d'action.
- Des détails de finition : icônes SVG, badges, ombres douces, coins arrondis
  cohérents, espacements généreux, états au survol, carte « recommandée »
  mise en avant dans une grille d'offres.
- Ajoute un pied de page complet (liens, contact, mentions) même s'il n'est
  pas dessiné, sans modifier les blocs du croquis.

CONTRAINTES TECHNIQUES :
- Document HTML5 complet : commence par <!DOCTYPE html>, termine par </html>.
- Tailwind via <script src="https://cdn.tailwindcss.com"></script>.
- Icônes : SVG inline (pas de bibliothèque externe obligatoire).
- IMAGES : n'utilise AUCUNE photo et n'écris JAMAIS d'URL d'image. Chaque
  emplacement d'image du croquis devient une illustration simple en SVG inline
  ou un bloc en dégradé CSS, aux couleurs de la palette et au bon format,
  évoquant le sujet (formes simples ou motifs abstraits).
- RESPONSIVE EN 3 TAILLES (la page sera vue sur téléphone 390 px, tablette
  768 px et ordinateur 1440 px) :
  · ajoute <meta name="viewport" content="width=device-width, initial-scale=1"> ;
  · MOBILE = classes sans préfixe ; TABLETTE = préfixe md: (dès 768 px) ;
    ORDINATEUR = préfixe lg: (dès 1024 px). Ex. grid-cols-1 md:grid-cols-2
    lg:grid-cols-3, text-3xl md:text-5xl lg:text-6xl, px-5 md:px-8 lg:px-12 ;
  · aucune largeur ou hauteur fixe en pixels sur les blocs, pas de
    position absolue pour la mise en page, images et SVG en w-full ;
  · MOBILE : une seule colonne, menu replié en icône « burger » (aucun
    JavaScript : un élément <details> suffit), barre de recherche sous le logo
    ou en icône, boutons et liens d'au moins 44 px de haut ;
  · TABLETTE : 2 colonnes au maximum pour les grilles de cartes (une 3e carte
    passe en dessous, centrée ou en pleine largeur) ; bannière avec texte et
    visuel l'un au-dessus de l'autre ou côte à côte s'il y a la place ; menu
    complet seulement s'il tient sur une ligne, sinon burger ; titres de taille
    intermédiaire ; marges latérales confortables ;
  · ORDINATEUR : disposition complète du croquis (toutes les colonnes) ;
  · aucun débordement horizontal à aucune taille.
- Micro-interactions sobres au survol.
- RETOUR : uniquement le code HTML brut, sans explication ni bloc markdown.`;

export const STYLES = {
  classique: {
    nom: 'Classique',
    consigne: `[STYLE : CLASSIQUE] Respecte strictement la disposition et les proportions du
croquis. Conventions éprouvées du secteur : grille régulière, hiérarchie claire,
typographie sans-serif nette (ex. Inter), sections alternées blanc / gris très
clair, cartes rounded-xl avec bordure fine et ombre douce, boutons à fort
contraste. Le résultat doit rassurer et ressembler à un site professionnel.`,
  },
  alternatif: {
    nom: 'Alternatif',
    consigne: `[STYLE : ALTERNATIF] Mêmes blocs, même ordre, mais une direction visuelle
nettement différente d'un site classique : typographie de caractère (serif
élégante pour les titres ou grotesque marquée), grands espacements, composition
légèrement asymétrique, fond chaud ou couleur franche dominante, contrastes
affirmés. Reste crédible et utilisable.`,
  },
  original: {
    nom: 'Original',
    consigne: `[STYLE : ORIGINAL] Proposition la plus audacieuse : garde tous les contenus et
l'ordre des blocs, mais réinterprète librement leur mise en forme. Titres très
grands (font-black, tracking-tight), grille éditoriale ou cassée,
chevauchements, formes graphiques, fond sombre ou couleurs vives selon la
palette. Le site doit surprendre tout en restant lisible.`,
  },
};

export function blocPalette(palette = []) {
  const couleurs = palette.filter((c) => /^#[0-9a-f]{6}$/i.test(c));
  if (!couleurs.length) {
    return `Aucune palette imposée : compose une palette adaptée au sujet et au style,
en tenant compte des couleurs éventuelles du croquis.`;
  }
  return `Palette imposée : ${couleurs.join(', ')}. La première est la couleur
principale. Utilise ces couleurs, plus blanc, noir et nuances neutres pour les
fonds et le texte ; tu peux en dériver des teintes plus claires ou plus foncées,
mais aucune autre couleur. Garde un contraste de texte lisible. Dose ces
couleurs selon la direction artistique demandée.`;
}

/** Choix proposés dans l'interface (influencent le prompt). */
export const TYPES_SITE = [
  { id: '', nom: 'À déduire du croquis' },
  { id: 'vitrine', nom: 'Site vitrine / présentation' },
  { id: 'e-commerce', nom: 'Boutique en ligne' },
  { id: 'service', nom: 'Prestation de service / abonnement' },
  { id: 'restaurant', nom: 'Restaurant / café' },
  { id: 'portfolio', nom: 'Portfolio / artiste' },
  { id: 'saas', nom: 'Logiciel / application (SaaS)' },
  { id: 'association', nom: 'Association / collectivité' },
  { id: 'evenement', nom: 'Événement' },
];

/** Ambiances proposées et leur traduction visuelle (envoyée à l'IA). */
export const AMBIANCES_DETAILS = {
  Chaleureuse: 'tons chauds (terracotta, ocre, crème), coins arrondis, typographie ronde et accueillante, textes au ton amical',
  Minimaliste: 'beaucoup de blanc, 1 couleur d\'accent au maximum, typographie fine, peu d\'éléments, grilles très aérées',
  'Élégante': 'serif raffinée pour les titres, tons sobres (noir, ivoire, doré discret), filets fins, grands espacements',
  Luxe: 'fond sombre ou ivoire, accents dorés, serif haute couture, majuscules espacées, images plein cadre',
  Ludique: 'couleurs vives et variées, formes arrondies et décalées, illustrations amusantes, typographie ronde et épaisse',
  Nature: 'verts, beiges et bruns, formes organiques, motifs de feuilles en SVG, typographie douce',
  Tech: 'fond sombre ou bleu nuit, accents néon ou électriques, typographie géométrique, grilles et lignes fines, effets de profondeur',
  Dynamique: 'contrastes forts, diagonales, typographie grasse et condensée, couleurs énergiques, sections rythmées',
  Douce: 'pastels, dégradés légers, coins très arrondis, ombres très douces, typographie légère',
  Sérieuse: 'bleus profonds et gris, grille stricte, typographie sobre, chiffres et preuves mis en avant',
  Rétro: 'couleurs passées (moutarde, rouille, vert sauge), typographie d\'affiche, textures de papier, badges',
  Moderne: 'sans-serif contemporaine, aplats francs, cartes nettes, grands visuels, micro-détails soignés',
  Artisanale: 'tons naturels et papier kraft, typographie manuscrite pour les accents, illustrations au trait, esprit fait main',
  Artistique: 'compositions libres et asymétriques, couleurs audacieuses ou inattendues, typographie expressive, touches peintes ou dessinées en SVG, esprit galerie ou atelier d\'artiste',
  'Bohème': 'tons terreux et rosés, motifs ethniques légers, typographie script en accent, formes libres',
  Industrielle: 'gris béton, noir, acier, accent orange ou jaune, typographie condensée, structure en blocs',
  Futuriste: 'fond très sombre, dégradés violets ou cyan, formes géométriques, effets de verre, typographie large et espacée',
  Zen: 'beaucoup d\'espace, tons neutres et verts pâles, formes rondes, typographie légère, rythme calme',
  Festive: 'couleurs éclatantes, confettis ou formes graphiques en SVG, typographie expressive, ton enthousiaste',
  Sportive: 'couleurs vives et contrastées, typographie italique ou condensée grasse, diagonales, chiffres de performance',
  Enfantine: 'couleurs primaires douces, formes très rondes, illustrations naïves en SVG, typographie ronde et grande',
  Professionnelle: 'palette sobre, mise en page claire, typographie neutre, logos de confiance et témoignages en avant',
};
export const AMBIANCES = Object.keys(AMBIANCES_DETAILS);

function blocContexte({ typeSite = '', ambiances = [], brief = '' } = {}) {
  const lignes = [];
  const t = TYPES_SITE.find((x) => x.id === typeSite);
  if (t && t.id) lignes.push(`Type de site : ${t.nom}. Adapte les contenus, les appels à l'action et les sections à ce type de site.`);
  const a = ambiances.filter((x) => AMBIANCES.includes(x));
  if (a.length) {
    lignes.push(`Ambiance souhaitée : ${a.join(', ')}. Traduis-la dans la typographie, les couleurs, les formes et le ton des textes, à la manière de la direction artistique demandée :`);
    a.forEach((x) => lignes.push(`- ${x} : ${AMBIANCES_DETAILS[x]}.`));
    lignes.push('Si une palette est imposée, elle reste prioritaire sur les couleurs suggérées par l\'ambiance.');
  }
  lignes.push(brief.trim() ? `Brief du projet : ${brief.trim().slice(0, 1500)}` : 'Pas de brief : déduis le sujet du croquis ou choisis un sujet plausible.');
  return lignes.join('\n');
}

/** Prompt complet pour un style donné, enrichi des choix faits dans l'interface. */
export function construirePrompt({ style = 'classique', palette = [], brief = '', typeSite = '', ambiances = [] } = {}) {
  const s = STYLES[style];
  if (!s) throw new Error(`Style inconnu : ${style}`);
  return [BASE_PROMPT, blocPalette(palette), s.consigne, blocContexte({ typeSite, ambiances, brief })].join('\n\n');
}

/** Consigne d'ajustement d'une maquette existante. */
export function promptAjustement(consigne) {
  return `Modifie cette page selon la demande suivante, en gardant tout le reste, la
même direction artistique et la même palette : ${consigne}
Renvoie la page HTML complète, uniquement le code.`;
}
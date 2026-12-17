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
- Responsive (classes sm:, md:, lg:), micro-interactions sobres au survol.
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

/** Prompt complet pour un style donné. */
export function construirePrompt({ style = 'classique', palette = [], brief = '' } = {}) {
  const s = STYLES[style];
  if (!s) throw new Error(`Style inconnu : ${style}`);
  const b = brief.trim()
    ? `Brief du projet : ${brief.trim()}`
    : 'Pas de brief : déduis le sujet du croquis ou choisis un sujet plausible.';
  return [BASE_PROMPT, blocPalette(palette), s.consigne, b].join('\n\n');
}

/** Consigne d'ajustement d'une maquette existante. */
export function promptAjustement(consigne) {
  return `Modifie cette page selon la demande suivante, en gardant tout le reste, la
même direction artistique et la même palette : ${consigne}
Renvoie la page HTML complète, uniquement le code.`;
}
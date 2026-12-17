// Guide du bon croquis : les conventions que l'IA sait lire (elles correspondent au prompt,
// voir src/utils/prompts.js) et les règles d'un bon wireframe.

const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
const Txt = ({ x, y, children, size = 13 }) => <text x={x} y={y} fontSize={size} fill="currentColor" fontStyle="italic" fontFamily="'Comic Sans MS','Segoe Print',cursive">{children}</text>;

const CONVENTIONS = [
  { titre: 'Image', texte: 'Un rectangle barré d\'une croix.', svg: <><rect x="20" y="10" width="80" height="50" rx="3" {...T} /><path d="M20 10 L100 60 M100 10 L20 60" {...T} /></> },
  { titre: 'Bannière ou fond visuel', texte: 'Une zone hachurée. L\'IA la remplace par un visuel, jamais par des hachures.', svg: <><rect x="10" y="10" width="100" height="50" rx="3" {...T} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${14 + i * 18} 58 L${34 + i * 18} 12`} {...T} strokeWidth={1.4} />)}</> },
  { titre: 'Texte', texte: 'Des traits : un trait épais pour un titre, des traits fins pour un paragraphe.', svg: <><path d="M15 18 H90" {...T} strokeWidth={4} /><path d="M15 34 H105 M15 44 H98 M15 54 H70" {...T} strokeWidth={1.6} /></> },
  { titre: 'Mots écrits', texte: 'Les vrais titres, menus et libellés : l\'IA les reprend tels quels.', svg: <><Txt x="8" y="30" size={14}>Suivi nutritionnel</Txt><Txt x="8" y="54" size={11}>Accueil · Tarifs · Contact</Txt></> },
  { titre: 'Bouton', texte: 'Un petit rectangle arrondi, avec son libellé écrit dedans.', svg: <><rect x="25" y="20" width="70" height="30" rx="12" {...T} /><Txt x="36" y="40">Réserver</Txt></> },
  { titre: 'Barre de recherche', texte: 'Un rectangle arrondi avec une loupe.', svg: <><rect x="10" y="22" width="100" height="26" rx="13" {...T} /><circle cx="92" cy="34" r="6" {...T} /><path d="M96 38 L101 43" {...T} /></> },
  { titre: 'Icônes', texte: 'Des petits dessins simples : compte, panier, cœur, menu « burger »…', svg: <><circle cx="20" cy="27" r="6" {...T} /><path d="M10 45 Q20 32 30 45 Z" {...T} /><path d="M44 25 H50 L55 42 H70 L74 30 H52" {...T} /><circle cx="57" cy="48" r="2.5" {...T} /><circle cx="68" cy="48" r="2.5" {...T} /><path d="M85 30 Q85 22 92 25 Q99 22 99 30 Q99 38 92 45 Q85 38 85 30 Z" {...T} /><path d="M106 26 H116 M106 34 H116 M106 42 H116" {...T} /></> },
  { titre: 'Cartes en colonnes', texte: 'Des blocs côte à côte : l\'IA en fait une grille de cartes (offres, services…).', svg: <>{[10, 45, 80].map((x) => <g key={x}><rect x={x} y="8" width="30" height="54" rx="3" {...T} /><path d={`M${x + 6} 20 H${x + 24} M${x + 6} 30 H${x + 20} M${x + 6} 38 H${x + 22}`} {...T} strokeWidth={1.4} /></g>)}</> },
  { titre: 'Prix et chiffres', texte: 'Écrivez-les : ils sont repris tels quels.', svg: <><Txt x="15" y="42" size={22}>10 €</Txt><Txt x="68" y="42" size={22}>30 €</Txt></> },
  { titre: 'Couleur', texte: 'Coloriez une zone ou écrivez la couleur : c\'est une indication pour l\'IA.', svg: <><rect x="10" y="12" width="100" height="22" rx="3" fill="#7fb3e8" opacity=".55" /><rect x="10" y="12" width="100" height="22" rx="3" {...T} /><Txt x="14" y="56">← bleu foncé</Txt></> },
  { titre: 'Annotation', texte: 'Une flèche et une note pour préciser : « carrousel », « vidéo », « formulaire »…', svg: <><rect x="10" y="15" width="50" height="40" rx="3" {...T} /><path d="M62 35 L82 30" {...T} /><path d="M76 26 L82 30 L76 34" {...T} /><Txt x="84" y="34" size={12}>vidéo</Txt></> },
  { titre: 'Champ de formulaire', texte: 'Un rectangle allongé avec son intitulé au-dessus.', svg: <><Txt x="12" y="22" size={12}>E-mail</Txt><rect x="10" y="28" width="100" height="22" rx="4" {...T} /></> },
];

const REGLES = [
  ['Une feuille = une page', 'Dessinez une seule page par croquis, de haut en bas, dans l\'ordre où on la fait défiler.'],
  ['La structure d\'abord', 'En-tête (logo, menu), bannière principale, sections de contenu, pied de page. Pas besoin de tout détailler.'],
  ['Des blocs alignés', 'Alignez les blocs sur des colonnes imaginaires : l\'IA respecte mieux une grille nette.'],
  ['Des proportions justes', 'Un bloc deux fois plus grand sur le papier sera deux fois plus important sur la page.'],
  ['Les mots qui comptent', 'Écrivez le nom de la marque, les titres principaux, les boutons et les prix. Le reste peut rester en traits.'],
  ['Annotez le reste', 'Ce qui ne se dessine pas (animation, carrousel, vidéo, formulaire) s\'écrit avec une flèche.'],
  ['Pas de décoration', 'Ne dessinez ni ombres, ni motifs, ni effets : c\'est le rôle de l\'IA et des styles.'],
  ['Une idée par bloc', 'Un bloc = un message (présenter, rassurer, vendre, contacter). Évitez les blocs fourre-tout.'],
];

const PHOTO = [
  'Feuille posée à plat, prise bien de face (pas en biais).',
  'Lumière du jour, sans ombre de la main ou du téléphone sur la feuille.',
  'Cadrage serré sur la feuille ; sinon, recadrez avec « Retoucher la photo ».',
  'Feutre noir ou stylo foncé plutôt que crayon à papier clair.',
  'Papier blanc uni de préférence (le quadrillage fort gêne la lecture).',
  'Photo d\'un écran ou d\'une tablette : possible, mais recadrez sur le dessin.',
  'Format JPEG ou PNG (sur iPhone, réglage « Le plus compatible » ou export en JPEG).',
];

export default function Guide() {
  return (
    <main className="page guide">
      <h2>Faire un bon croquis</h2>
      <p className="chapeau">
        L'IA lit votre croquis comme un wireframe : une maquette en fil de fer qui montre <strong>où</strong> sont les choses,
        pas à quoi elles ressemblent. Plus le croquis est clair, plus les trois propositions seront fidèles.
      </p>

      <section>
        <h3>L'exemple type</h3>
        <figure className="exemple">
          <svg viewBox="0 0 520 330" role="img" aria-label="Exemple de wireframe annoté : en-tête, bannière, trois offres, pied de page">
            <rect x="20" y="10" width="330" height="310" rx="4" {...T} />
            <Txt x="34" y="38" size={16}>ROXANE</Txt>
            <rect x="120" y="24" width="120" height="20" rx="10" {...T} strokeWidth={1.6} /><circle cx="228" cy="34" r="5" {...T} strokeWidth={1.6} />
            <circle cx="300" cy="30" r="5" {...T} /><path d="M291 44 Q300 34 309 44" {...T} /><path d="M318 26 H323 L327 40 H338 L341 30 H325" {...T} strokeWidth={1.6} />
            <path d="M20 56 H350" {...T} strokeWidth={1.4} />
            <rect x="34" y="68" width="302" height="86" rx="3" {...T} strokeWidth={1.4} />
            {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${40 + i * 25} 150 L${62 + i * 25} 72`} {...T} strokeWidth={1} opacity=".55" />)}
            <Txt x="50" y="106" size={18}>Suivi nutritionnel</Txt>
            <rect x="50" y="124" width="70" height="20" rx="8" {...T} strokeWidth={1.6} /><Txt x="58" y="138" size={11}>Réserver</Txt>
            {[34, 136, 238].map((x, i) => <g key={x}><rect x={x} y="168" width="96" height="112" rx="3" {...T} strokeWidth={1.6} /><Txt x={x + 14} y="188" size={12}>{`Forfait ${i + 1}`}</Txt><path d={`M${x + 12} 204 H${x + 80} M${x + 12} 216 H${x + 72} M${x + 12} 228 H${x + 76}`} {...T} strokeWidth={1.2} /><Txt x={x + 30} y="266" size={15}>{`${(i + 1) * 10} €`}</Txt></g>)}
            <path d="M34 300 H200 M34 310 H140" {...T} strokeWidth={1.2} />
            {[['En-tête : logo, recherche, compte, panier', 34], ['Bannière hachurée = visuel de fond', 110], ['Titre et bouton écrits = repris tels quels', 132], ['3 colonnes = grille d\'offres', 224], ['Pied de page', 305]].map(([t, y]) => (
              <g key={t}><path d={`M352 ${y} H372`} {...T} strokeWidth={1} strokeDasharray="3 3" /><text x="378" y={y + 4} fontSize="12" fill="currentColor">{t}</text></g>
            ))}
          </svg>
        </figure>
      </section>

      <section>
        <h3>Les conventions que l'IA reconnaît</h3>
        <div className="conventions">
          {CONVENTIONS.map((c) => (
            <article key={c.titre} className="convention">
              <svg viewBox="0 0 120 70" aria-hidden="true">{c.svg}</svg>
              <div><h4>{c.titre}</h4><p>{c.texte}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h3>Les règles d'un bon wireframe</h3>
        <ol className="regles">
          {REGLES.map(([t, d]) => <li key={t}><strong>{t}.</strong> {d}</li>)}
        </ol>
      </section>

      <section>
        <h3>Bien prendre la photo</h3>
        <ul className="liste">{PHOTO.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>

      <section className="encart">
        <h3>Avant d'envoyer, vérifiez</h3>
        <ul className="liste coches">
          <li>Le nom de la marque et le titre principal sont écrits lisiblement.</li>
          <li>Chaque image est un rectangle barré (ou une zone hachurée pour un fond).</li>
          <li>Les boutons ont leur libellé.</li>
          <li>La photo est nette, droite et recadrée sur la feuille.</li>
          <li>Dans l'atelier : type de site, ambiance, couleurs et brief renseignés si vous les connaissez.</li>
        </ul>
        <p><a href="#/">← Retour à la forge</a></p>
      </section>
    </main>
  );
}

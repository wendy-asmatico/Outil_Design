import { useEffect, useRef, useState } from 'react';
import { STYLES } from '../utils/prompts.js';
import ForgeLoader from './ForgeLoader.jsx';

const ECRANS = [
  { id: 'ordinateur', nom: 'Ordinateur', largeur: 1440 },
  { id: 'tablette', nom: 'Tablette', largeur: 768 },
  { id: 'mobile', nom: 'Mobile', largeur: 390 },
];

/** Progression estimée (on ne connaît pas la durée à l'avance) puis passage à 100 % à la fin. */
function useProgression(v) {
  const fini = v.etat === 'ok' || v.etat === 'erreur';
  const [p, setP] = useState(fini ? 1 : 0);
  const [revele, setRevele] = useState(fini);

  useEffect(() => {
    if (v.etat === 'vide') { setP(0); setRevele(false); return undefined; }
    if (v.etat === 'cours') {
      setRevele(false);
      setP(0);
      const id = setInterval(() => {
        const t = (Date.now() - v.debut) / 1000;
        const cible = 0.95 * (1 - Math.exp(-t / 9)); // monte vite puis ralentit vers 95 %
        setP((x) => x + (cible - x) * 0.3);
      }, 100);
      return () => clearInterval(id);
    }
    const id = setInterval(() => setP((x) => (x > 0.995 ? 1 : x + (1 - x) * 0.25)), 60);
    return () => clearInterval(id);
  }, [v.etat, v.debut]);

  useEffect(() => { if (fini && p >= 1) setRevele(true); }, [fini, p]);
  return { p, revele };
}

function Scene({ html, largeur }) {
  const ref = useRef(null);
  const [dim, setDim] = useState({ l: 800, h: 600 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setDim({ l: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const echelle = Math.min(1, dim.l / largeur);
  return (
    <div className="scene" ref={ref}>
      <iframe
        title="Maquette générée"
        sandbox="allow-scripts"
        srcDoc={html}
        style={{
          width: largeur,
          height: dim.h / echelle,
          transform: `scale(${echelle})`,
          left: Math.max(0, (dim.l - largeur * echelle) / 2),
        }}
      />
    </div>
  );
}

function VueVariante({ id, v, image, couleurs, ecran, onRefaire, onAjuster }) {
  const { p, revele } = useProgression(v);
  const [consigne, setConsigne] = useState('');
  const [info, setInfo] = useState('');
  const nom = STYLES[id].nom;

  const copier = async () => {
    try { await navigator.clipboard.writeText(v.html); setInfo('Code HTML copié.'); } catch { setInfo('Copie refusée par le navigateur.'); }
  };
  const telecharger = () => {
    const url = URL.createObjectURL(new Blob([v.html], { type: 'text/html' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `maquette-${id}.html` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const ajuster = (e) => {
    e.preventDefault();
    if (!consigne.trim()) { setInfo('Décrivez l\'ajustement voulu.'); return; }
    onAjuster(id, consigne.trim());
    setConsigne('');
    setInfo('');
  };

  const enCours = v.etat === 'cours';
  return (
    <>
      <div className="fenetre">
        <div className="barre" aria-hidden="true"><i /><i /><i /><span>{id}.maquette.local</span></div>
        <div className="ecran">
          {v.html && <Scene html={v.html} largeur={ecran.largeur} />}
          {v.etat === 'vide' && <div className="vide">Les maquettes apparaîtront ici. Importez une photo, réglez les options, puis lancez la forge.</div>}
          {v.etat === 'erreur' && !v.html && revele && (
            <div className="vide erreur"><p>{v.erreur}</p><button type="button" onClick={() => onRefaire(id)}>Réessayer ce style</button></div>
          )}
          {(enCours || (!revele && v.etat !== 'vide')) && image && (
            <div className="voile"><ForgeLoader image={image} progression={p} couleurs={couleurs} etiquette={nom} /></div>
          )}
        </div>
      </div>

      <div className="actions">
        <span className={`meta${v.etat === 'erreur' ? ' erreur' : ''}`}>
          {enCours && `Génération du style ${nom}…`}
          {v.etat === 'ok' && `Générée par ${v.meta?.nomModele} en ${((v.meta?.ms || 0) / 1000).toFixed(1)} s${v.meta?.replis?.length ? ' (IA de secours)' : ''}${v.meta?.tronque ? ' · page tronquée' : ''}`}
          {v.etat === 'erreur' && v.html && `Ajustement impossible : ${v.erreur}`}
          {info && ` · ${info}`}
        </span>
        <span className="ligne">
          <button type="button" disabled={!v.html || enCours} onClick={copier}>Copier le HTML</button>
          <button type="button" disabled={!v.html || enCours} onClick={telecharger}>Télécharger</button>
          <button type="button" disabled={enCours || v.etat === 'vide'} onClick={() => onRefaire(id)}>Refaire ce style</button>
        </span>
      </div>
      <form className="ajuster" onSubmit={ajuster}>
        <input
          value={consigne}
          onChange={(e) => setConsigne(e.target.value)}
          placeholder="Ajuster : passe l'en-tête en sombre, agrandis le titre…"
          disabled={!v.html || enCours}
          maxLength={500}
          aria-label="Ajustement demandé"
        />
        <button type="submit" disabled={!v.html || enCours}>Ajuster</button>
      </form>
    </>
  );
}

export default function PreviewGallery({ styles, variantes, actif, setActif, image, couleurs, onRefaire, onAjuster }) {
  const [ecran, setEcran] = useState(ECRANS[0]);
  const id = styles.includes(actif) ? actif : styles[0];

  return (
    <section className="panneau galerie" aria-label="Maquettes générées">
      <div className="entete-galerie">
        <div className="onglets" role="tablist">
          {styles.map((s) => (
            <button key={s} role="tab" aria-selected={s === id} onClick={() => setActif(s)}>
              <span className={`point ${variantes[s].etat}`} />{STYLES[s].nom}
            </button>
          ))}
        </div>
        <div className="ecrans" role="group" aria-label="Taille d'écran">
          {ECRANS.map((e) => (
            <button key={e.id} type="button" aria-pressed={e.id === ecran.id} onClick={() => setEcran(e)}>{e.nom}</button>
          ))}
        </div>
      </div>
      <VueVariante key={id} id={id} v={variantes[id]} image={image} couleurs={couleurs} ecran={ecran} onRefaire={onRefaire} onAjuster={onAjuster} />
    </section>
  );
}

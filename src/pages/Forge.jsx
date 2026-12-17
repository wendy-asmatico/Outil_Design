import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ImageUploader from '../components/ImageUploader.jsx';
import OptionsPanel from '../components/OptionsPanel.jsx';
import PreviewGallery from '../components/PreviewGallery.jsx';
import PhotoEditor from '../components/PhotoEditor.jsx';
import { chargerFichier, pivoter, preparer } from '../utils/imageProcessor.js';
import { genererStyle } from '../utils/api.js';
import { STYLES } from '../utils/prompts.js';

const TOUS = Object.keys(STYLES);
const variantesVides = () => Object.fromEntries(TOUS.map((s) => [s, { etat: 'vide' }]));

export default function Forge() {
  const [source, setSource] = useState(null); // canvas de la photo d'origine (orientée)
  const [erreurPhoto, setErreurPhoto] = useState('');
  const [edition, setEdition] = useState(false);
  const [options, setOptions] = useState({ typeSite: '', ambiances: [], palette: [], brief: '', styles: TOUS, contraste: true });
  const [variantes, setVariantes] = useState(variantesVides);
  const [actif, setActif] = useState(TOUS[0]);
  const [contexte, setContexte] = useState(null); // photo + options de la dernière forge
  const controleurs = useRef({});
  const departs = useRef([]);
  const variantesRef = useRef(variantes);
  variantesRef.current = variantes; // lecture immédiate de l'état courant (ajustements)

  const photo = useMemo(() => (source ? preparer(source, options.contraste) : null), [source, options.contraste]);
  const enCours = Object.values(variantes).some((v) => v.etat === 'cours');

  const prendreFichier = useCallback(async (fichier) => {
    setErreurPhoto('');
    try { setSource(await chargerFichier(fichier)); } catch (e) { setErreurPhoto(e.message); }
  }, []);

  // Coller une image (Cmd + V) n'importe où dans la page
  useEffect(() => {
    const coller = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
      if (item) prendreFichier(item.getAsFile());
    };
    window.addEventListener('paste', coller);
    return () => window.removeEventListener('paste', coller);
  }, [prendreFichier]);

  const majVariante = (style, maj) => setVariantes((vs) => ({ ...vs, [style]: { ...vs[style], ...maj } }));

  const lancerStyle = useCallback(async (style, ctx, ajustement = '') => {
    controleurs.current[style]?.abort();
    const ctrl = new AbortController();
    controleurs.current[style] = ctrl;
    const htmlPrecedent = variantesRef.current[style]?.html || '';
    majVariante(style, { etat: 'cours', debut: Date.now(), erreur: '' });
    try {
      const r = await genererStyle({ photo: ctx.photo, options: ctx.options, style, ajustement, htmlPrecedent: ajustement ? htmlPrecedent : undefined, signal: ctrl.signal });
      majVariante(style, { etat: 'ok', html: r.html, meta: r });
    } catch (e) {
      const arrete = e.name === 'AbortError';
      majVariante(style, { etat: 'erreur', erreur: arrete ? 'Génération arrêtée.' : e.message });
    } finally {
      window.dispatchEvent(new Event('quotas:maj')); // met à jour l'indicateur en haut
    }
  }, []);

  const forger = () => {
    if (enCours) {
      departs.current.forEach(clearTimeout);
      Object.values(controleurs.current).forEach((c) => c.abort());
      setVariantes((vs) => Object.fromEntries(Object.entries(vs).map(([k, v]) => [k, v.etat === 'cours' ? { ...v, etat: 'erreur', erreur: 'Génération arrêtée.' } : v])));
      return;
    }
    if (!photo) { setErreurPhoto('Importez d\'abord la photo d\'un croquis.'); return; }
    const ctx = { photo, options: { ...options } };
    setContexte(ctx);
    const debut = Date.now();
    setVariantes({ ...variantesVides(), ...Object.fromEntries(ctx.options.styles.map((s) => [s, { etat: 'cours', debut }])) });
    setActif(ctx.options.styles[0]);
    // Départs échelonnés (1,5 s) : évite de déclencher les limites « par minute » des paliers gratuits.
    departs.current = ctx.options.styles.map((s, i) => setTimeout(() => lancerStyle(s, ctx), i * 1500));
  };

  const stylesAffiches = contexte ? contexte.options.styles : options.styles;
  const paletteForge = (contexte || { options }).options.palette;
  const couleursForge = paletteForge.length >= 2 ? [paletteForge[0], paletteForge[1]] : ['#2f7dd1', '#d93838'];

  return (
    <>
      <main className="grille">
        <section className="panneau atelier" aria-label="Atelier">
          <h2>L'atelier</h2>
          <ImageUploader
            apercu={photo?.dataUrl}
            onFichier={prendreFichier}
            onRotation={() => setSource((s) => (s ? pivoter(s) : s))}
            onRetirer={() => setSource(null)}
            onRetoucher={() => setEdition(true)}
          />
          {erreurPhoto && <p className="alerte" role="alert">{erreurPhoto}</p>}
          <OptionsPanel options={options} setOptions={setOptions} desactive={enCours} />
          <button type="button" className="forger" onClick={forger}>
            {enCours ? 'Arrêter la forge' : `Forger ${options.styles.length > 1 ? `les ${options.styles.length} propositions` : 'la proposition'}`}
          </button>
        </section>

        <PreviewGallery
          styles={stylesAffiches}
          variantes={variantes}
          actif={actif}
          setActif={setActif}
          image={contexte?.photo.dataUrl}
          couleurs={couleursForge}
          onRefaire={(s) => contexte && lancerStyle(s, contexte)}
          onAjuster={(s, texte) => contexte && lancerStyle(s, contexte, texte)}
        />
      </main>
      {edition && source && (
        <PhotoEditor
          source={source}
          onAnnuler={() => setEdition(false)}
          onAppliquer={(c) => { setSource(c); setEdition(false); }}
        />
      )}
    </>
  );
}

import { useEffect, useState } from 'react';

const MESSAGES = ['Analyse du tracé…', 'Lecture des annotations…', 'Choix des couleurs…', 'Choix de la typographie…', 'Forgeage de la page…', 'Finitions…'];

/**
 * Animation d'attente demandée par l'équipe : le croquis se remplit de BAS EN HAUT.
 * Partie chargée : opaque, teintée de la couleur « chargé ».
 * Partie en attente : ~50 % d'opacité, teintée de la couleur « en attente ».
 * Une ligne en pointillés marque la limite.
 */
export default function ForgeLoader({ image, progression, couleurs = ['#2f7dd1', '#d93838'], etiquette }) {
  const [msg, setMsg] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMsg((m) => (m + 1) % MESSAGES.length), 2200);
    return () => clearInterval(t);
  }, []);
  const p = Math.max(0, Math.min(1, progression));
  const haut = `${((1 - p) * 100).toFixed(2)}%`;

  return (
    <div className="forge" role="status" aria-live="polite">
      <div className="forge-croquis">
        {/* en attente : 50 % */}
        <div className="couche attente">
          <img src={image} alt="" />
          <span className="teinte" style={{ background: couleurs[1] }} />
        </div>
        {/* chargé : opaque, révélé de bas en haut */}
        <div className="couche charge" style={{ clipPath: `inset(${haut} 0 0 0)` }}>
          <img src={image} alt="" />
          <span className="teinte" style={{ background: couleurs[0] }} />
        </div>
        <div className="limite" style={{ top: haut, opacity: p > 0.995 ? 0 : 1 }} />
      </div>
      <div className="forge-pct">{Math.round(p * 100)} %</div>
      <div className="forge-msg">{etiquette ? `${etiquette} · ` : ''}{MESSAGES[msg]}</div>
    </div>
  );
}

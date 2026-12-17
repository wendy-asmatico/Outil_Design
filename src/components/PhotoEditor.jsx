import { useEffect, useRef, useState } from 'react';
import { pivoter } from '../utils/imageProcessor.js';

const INITIAL = { angle: 0, lum: 0, contraste: 0, cadre: { x: 0, y: 0, w: 1, h: 1 } };

/** Redresse (angle fin), éclaircit / contraste, et recadre éventuellement. */
export function rendre(source, { angle, lum, contraste, cadre }, coteMax = Infinity, recadrer = true) {
  const k = Math.min(1, coteMax / Math.max(source.width, source.height));
  const W = Math.round(source.width * k);
  const H = Math.round(source.height * k);
  const tourne = document.createElement('canvas');
  tourne.width = W;
  tourne.height = H;
  const t = tourne.getContext('2d');
  t.fillStyle = '#fff';
  t.fillRect(0, 0, W, H);
  t.translate(W / 2, H / 2);
  t.rotate((angle * Math.PI) / 180);
  t.drawImage(source, -W / 2, -H / 2, W, H);

  const c = recadrer ? cadre : { x: 0, y: 0, w: 1, h: 1 };
  const sx = Math.round(c.x * W), sy = Math.round(c.y * H);
  const sw = Math.max(1, Math.round(c.w * W)), sh = Math.max(1, Math.round(c.h * H));
  const sortie = document.createElement('canvas');
  sortie.width = sw;
  sortie.height = sh;
  const o = sortie.getContext('2d');
  o.drawImage(tourne, sx, sy, sw, sh, 0, 0, sw, sh);

  if (lum || contraste) {
    const d = o.getImageData(0, 0, sw, sh);
    const p = d.data;
    const f = 1 + contraste / 100;
    const b = lum * 1.6;
    for (let i = 0; i < p.length; i += 4) {
      for (let j = 0; j < 3; j++) {
        const v = (p[i + j] - 128) * f + 128 + b;
        p[i + j] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
    }
    o.putImageData(d, 0, 0);
  }
  return sortie;
}

function Curseur({ label, value, min, max, step = 1, unite = '', onChange }) {
  return (
    <label className="curseur">
      <span>{label} <b>{value > 0 ? '+' : ''}{value}{unite}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

export default function PhotoEditor({ source, onAnnuler, onAppliquer }) {
  const [src, setSrc] = useState(source);
  const [r, setR] = useState(INITIAL);
  const canvasRef = useRef(null);
  const zoneRef = useRef(null);
  const geste = useRef(null);

  // Aperçu (sans recadrage : le cadre est dessiné par-dessus)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const apercu = rendre(src, r, 900, false);
      const cv = canvasRef.current;
      if (!cv) return;
      cv.width = apercu.width;
      cv.height = apercu.height;
      cv.getContext('2d').drawImage(apercu, 0, 0);
    });
    return () => cancelAnimationFrame(id);
  }, [src, r.angle, r.lum, r.contraste]);

  // Échap pour fermer
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onAnnuler(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onAnnuler]);

  const maj = (cle, v) => setR((x) => ({ ...x, [cle]: v }));

  // Recadrage à la souris / au doigt
  const debuter = (type) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    const z = zoneRef.current.getBoundingClientRect();
    geste.current = { type, x0: e.clientX, y0: e.clientY, cadre: r.cadre, zl: z.width, zh: z.height };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const bouger = (e) => {
    const g = geste.current;
    if (!g) return;
    const dx = (e.clientX - g.x0) / g.zl;
    const dy = (e.clientY - g.y0) / g.zh;
    const MIN = 0.1;
    let { x, y, w, h } = g.cadre;
    if (g.type === 'deplacer') {
      x = Math.min(Math.max(0, x + dx), 1 - w);
      y = Math.min(Math.max(0, y + dy), 1 - h);
    } else {
      if (g.type.includes('o')) { const nx = Math.min(Math.max(0, x + dx), x + w - MIN); w += x - nx; x = nx; }
      if (g.type.includes('e')) { w = Math.min(Math.max(MIN, w + dx), 1 - x); }
      if (g.type.includes('n')) { const ny = Math.min(Math.max(0, y + dy), y + h - MIN); h += y - ny; y = ny; }
      if (g.type.includes('s')) { h = Math.min(Math.max(MIN, h + dy), 1 - y); }
    }
    setR((v) => ({ ...v, cadre: { x, y, w, h } }));
  };
  const finir = () => { geste.current = null; };

  const appliquer = () => onAppliquer(rendre(src, r));
  const c = r.cadre;

  return (
    <div className="modale" role="dialog" aria-modal="true" aria-label="Retoucher la photo" onPointerMove={bouger} onPointerUp={finir}>
      <div className="modale-boite">
        <div className="modale-tete">
          <h2>Retoucher la photo</h2>
          <button type="button" onClick={onAnnuler} aria-label="Fermer">×</button>
        </div>
        <div className="editeur">
          <div className="editeur-apercu">
            <div className="zone" ref={zoneRef}>
              <canvas ref={canvasRef} />
              <div
                className="cadre"
                style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%` }}
                onPointerDown={debuter('deplacer')}
              >
                {['no', 'ne', 'so', 'se'].map((p) => (
                  <span key={p} className={`poignee ${p}`} onPointerDown={debuter(p)} />
                ))}
              </div>
            </div>
            <p className="aide">Glissez le cadre ou ses coins pour recadrer sur la feuille.</p>
          </div>
          <div className="editeur-reglages">
            <Curseur label="Redresser" value={r.angle} min={-15} max={15} step={0.5} unite="°" onChange={(v) => maj('angle', v)} />
            <Curseur label="Luminosité" value={r.lum} min={-60} max={60} onChange={(v) => maj('lum', v)} />
            <Curseur label="Contraste" value={r.contraste} min={-60} max={80} onChange={(v) => maj('contraste', v)} />
            <div className="ligne">
              <button type="button" onClick={() => { setSrc((s) => pivoter(s)); maj('cadre', INITIAL.cadre); }}>Pivoter 90°</button>
              <button type="button" onClick={() => { setSrc(source); setR(INITIAL); }}>Réinitialiser</button>
            </div>
            <p className="aide">L'option « Améliorer le contraste » de l'atelier s'applique en plus, après ces réglages.</p>
            <div className="ligne fin">
              <button type="button" onClick={onAnnuler}>Annuler</button>
              <button type="button" className="forger petit" onClick={appliquer}>Appliquer</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

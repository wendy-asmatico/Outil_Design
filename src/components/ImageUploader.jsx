import { useState } from 'react';

/** Zone d'import de la photo du croquis : clic, glisser-déposer (le collage est géré par App). */
export default function ImageUploader({ apercu, onFichier, onRotation, onRetirer, onRetoucher }) {
  const [survol, setSurvol] = useState(false);

  const deposer = (e) => {
    e.preventDefault();
    setSurvol(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFichier(f);
  };

  return (
    <div className="bloc">
      <label
        className={`depot${survol ? ' survol' : ''}${apercu ? ' rempli' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragLeave={() => setSurvol(false)}
        onDrop={deposer}
      >
        {apercu ? (
          <img src={apercu} alt="Croquis préparé pour l'IA" />
        ) : (
          <span className="depot-texte">
            <strong>Déposez la photo du croquis</strong>
            <span>ou cliquez pour choisir un fichier / prendre une photo, ou collez une image (Cmd + V)</span>
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onFichier(f); e.target.value = ''; }}
        />
      </label>
      {apercu && (
        <div className="ligne">
          <button type="button" onClick={onRetoucher}>Retoucher la photo</button>
          <button type="button" onClick={onRotation}>Pivoter 90°</button>
          <button type="button" onClick={onRetirer}>Changer de photo</button>
        </div>
      )}
      <p className="aide">Feuille à plat, bonne lumière, cadrage serré, traits au feutre foncé. <a href="#/guide">Guide du bon croquis</a></p>
    </div>
  );
}

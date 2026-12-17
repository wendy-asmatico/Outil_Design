const SUGGESTIONS = ['#1f3a5f', '#f2b134', '#e85d4a', '#2a9d8f', '#f4efe6'];

/** Jusqu'à 5 couleurs ; la première est la couleur principale. */
export default function PalettePicker({ palette, onChange }) {
  const modifier = (i, v) => onChange(palette.map((c, j) => (j === i ? v : c)));
  const retirer = (i) => onChange(palette.filter((_, j) => j !== i));
  const ajouter = () => onChange([...palette, SUGGESTIONS.find((c) => !palette.includes(c)) || '#888888']);

  return (
    <div className="palette">
      {palette.map((c, i) => (
        <span className="pastille" key={i}>
          <input type="color" value={c} onChange={(e) => modifier(i, e.target.value)} aria-label={`Couleur ${i + 1}`} />
          {i === 0 && <small>principale</small>}
          <button type="button" onClick={() => retirer(i)} aria-label={`Retirer la couleur ${i + 1}`}>×</button>
        </span>
      ))}
      {palette.length < 5 && <button type="button" onClick={ajouter}>+ Couleur</button>}
    </div>
  );
}

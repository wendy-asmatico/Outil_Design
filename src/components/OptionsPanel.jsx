import { TYPES_SITE, AMBIANCES, STYLES } from '../utils/prompts.js';
import PalettePicker from './PalettePicker.jsx';

/** Choix de l'utilisateur : ils sont transmis à l'IA et orientent les maquettes. */
export default function OptionsPanel({ options, setOptions, desactive }) {
  const maj = (cle, valeur) => setOptions((o) => ({ ...o, [cle]: valeur }));
  const basculer = (cle, valeur, max) => setOptions((o) => {
    const liste = o[cle].includes(valeur) ? o[cle].filter((x) => x !== valeur) : [...o[cle], valeur];
    return { ...o, [cle]: liste.slice(-max) };
  });

  return (
    <fieldset className="options" disabled={desactive}>
      <label className="champ">
        <span>Type de site</span>
        <select value={options.typeSite} onChange={(e) => maj('typeSite', e.target.value)}>
          {TYPES_SITE.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}
        </select>
      </label>

      <div className="champ">
        <span>Ambiance <small>(jusqu'à 3)</small></span>
        <div className="puces">
          {AMBIANCES.map((a) => (
            <button type="button" key={a} aria-pressed={options.ambiances.includes(a)} onClick={() => basculer('ambiances', a, 3)}>{a}</button>
          ))}
        </div>
      </div>

      <div className="champ">
        <span>Couleurs du site <small>(sinon l'IA compose la palette)</small></span>
        <PalettePicker palette={options.palette} onChange={(p) => maj('palette', p)} />
      </div>

      <label className="champ">
        <span>Brief <small>(facultatif)</small></span>
        <textarea
          rows={3}
          maxLength={1500}
          value={options.brief}
          onChange={(e) => maj('brief', e.target.value)}
          placeholder="Ex. Roxane, diététicienne à Lyon, propose 3 formules de suivi ; cible : jeunes actifs."
        />
      </label>

      <div className="champ">
        <span>Styles à générer <small>(1 requête chacun)</small></span>
        <div className="puces">
          {Object.entries(STYLES).map(([id, s]) => (
            <button
              type="button"
              key={id}
              aria-pressed={options.styles.includes(id)}
              onClick={() => setOptions((o) => {
                const l = o.styles.includes(id) ? o.styles.filter((x) => x !== id) : [...o.styles, id];
                return { ...o, styles: l.length ? Object.keys(STYLES).filter((k) => l.includes(k)) : o.styles };
              })}
            >{s.nom}</button>
          ))}
        </div>
      </div>

      <label className="case">
        <input type="checkbox" checked={options.contraste} onChange={(e) => maj('contraste', e.target.checked)} />
        Améliorer le contraste de la photo
      </label>
    </fieldset>
  );
}

import { useState } from 'react';
import { reinitialiserQuotas } from '../utils/api.js';

const duree = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}` : `${min} min`);
const heureParis = (min) => new Date(Date.now() + min * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export default function Quotas({ quotas, erreur, actualiser, setQuotas }) {
  const [info, setInfo] = useState('');

  const oublier = async () => {
    try { setQuotas(await reinitialiserQuotas()); setInfo('Blocages oubliés : la prochaine forge réessaiera toutes les IA.'); } catch (e) { setInfo(e.message); }
  };

  return (
    <main className="page">
      <div className="page-tete">
        <h2>Quotas gratuits du jour</h2>
        <div className="ligne">
          <button type="button" onClick={actualiser}>Actualiser</button>
          <button type="button" onClick={oublier}>Oublier les blocages mémorisés</button>
        </div>
      </div>
      {info && <p className="info">{info}</p>}
      {erreur && <p className="alerte">Impossible de lire les quotas : {erreur}. Le serveur (npm run dev) est-il lancé ?</p>}

      {quotas && (
        <>
          <p className="chapeau">
            Il reste environ <strong>{quotas.restantTotal} requêtes gratuites</strong> aujourd'hui, toutes IA confondues.
            Une forge consomme <strong>1 requête par style</strong> (3 pour les trois styles), plus 1 par ajustement ou « Refaire ».
          </p>
          {!quotas.groupes.length && <p className="alerte">Aucune clé d'IA n'est configurée : ajoutez GEMINI_API_KEY et OPENROUTER_API_KEY dans le fichier .env, puis relancez npm run dev.</p>}

          <div className="cartes-quotas">
            {quotas.groupes.map((g) => {
              const part = Math.min(1, g.utilises / g.limite);
              return (
                <article key={g.id} className={`carte-quota${g.indisponible ? ' bloque' : ''}`}>
                  <header>
                    <h3>{g.nom}</h3>
                    <span className={`etat ${g.indisponible ? 'non' : 'oui'}`}>{g.indisponible ? 'Indisponible' : 'Disponible'}</span>
                  </header>
                  <div className="chiffre"><strong>{g.restant}</strong> / {g.limite} restantes</div>
                  <div className="barre-quota" aria-hidden="true"><span style={{ width: `${part * 100}%` }} /></div>
                  <ul>
                    <li>{g.utilises} maquette{g.utilises > 1 ? 's' : ''} générée{g.utilises > 1 ? 's' : ''} aujourd'hui{g.refus ? `, ${g.refus} refus pour quota` : ''}</li>
                    {g.indisponible && <li className="rouge">{g.raison} : réessai possible dans {duree(g.dispoDansMin)} (vers {heureParis(g.dispoDansMin)})</li>}
                    <li>Remise à zéro dans {duree(g.remiseDansMin)} (vers {heureParis(g.remiseDansMin)}, heure de votre ordinateur)</li>
                    <li className="doux">Modèle : {g.modele}</li>
                    <li className="doux">{g.source} <a href={g.lien} target="_blank" rel="noreferrer">Voir chez le fournisseur ↗</a></li>
                  </ul>
                </article>
              );
            })}
          </div>

          <section className="encart">
            <h3>Comment c'est calculé</h3>
            <ul>
              <li>{quotas.mesure} Les requêtes faites ailleurs avec les mêmes clés (un collègue, un autre ordinateur) ne sont pas comptées : les chiffres réels peuvent être plus bas.</li>
              <li>Les fournisseurs n'indiquent pas le « reste » d'une clé gratuite. Les limites affichées sont des estimations, réglables dans .env : QUOTA_GEMINI_FLASH, QUOTA_GEMINI_LITE, QUOTA_OPENROUTER. Votre vraie limite Gemini est visible dans Google AI Studio.</li>
              <li>Quand une IA refuse pour quota, l'outil la met de côté (1 minute pour une limite par minute, jusqu'à la remise à zéro pour un quota du jour) et passe à la suivante.</li>
            </ul>
            <h3>Pour économiser les quotas</h3>
            <ul>
              <li>Ne générez que le style utile (case « Styles à générer » de l'atelier), puis les autres si besoin.</li>
              <li>Préférez « Ajuster » à « Refaire » pour une petite correction : le résultat est plus prévisible.</li>
              <li>Testez l'interface avec npm run dev:simulation : aucune requête consommée.</li>
            </ul>
          </section>
        </>
      )}
    </main>
  );
}

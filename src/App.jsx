import { useEffect, useState } from 'react';
import Forge from './pages/Forge.jsx';
import Guide from './pages/Guide.jsx';
import Quotas from './pages/Quotas.jsx';
import useQuotas from './useQuotas.js';

const PAGES = [
  { id: '', nom: 'La Forge' },
  { id: 'guide', nom: 'Guide du croquis' },
  { id: 'quotas', nom: 'Quotas' },
];
const pageCourante = () => window.location.hash.replace(/^#\/?/, '');

function IndicateurQuotas({ quotas, erreur }) {
  if (erreur) return <a className="jauge rouge" href="#/quotas">Quotas : serveur injoignable</a>;
  if (!quotas) return null;
  if (!quotas.groupes.length) return <a className="jauge rouge" href="#/quotas">Aucune clé d'IA configurée</a>;
  const n = quotas.restantTotal;
  const couleur = n <= 3 ? 'rouge' : n <= 15 ? 'orange' : 'vert';
  return (
    <a className={`jauge ${couleur}`} href="#/quotas" title="Estimation des requêtes gratuites restantes aujourd'hui">
      <span className="point" />≈ {n} requête{n > 1 ? 's' : ''} gratuite{n > 1 ? 's' : ''} restante{n > 1 ? 's' : ''}
      {quotas.simulation && <small> · simulation</small>}
    </a>
  );
}

export default function App() {
  const [page, setPage] = useState(pageCourante);
  const q = useQuotas();
  useEffect(() => {
    const f = () => { setPage(pageCourante()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  return (
    <>
      <header className="entete">
        <div className="titre">
          <h1>La Forge</h1>
          <p>Photo d'un croquis → propositions de maquette. IA gratuites, aucun stockage.</p>
        </div>
        <nav className="nav" aria-label="Pages">
          {PAGES.map((p) => (
            <a key={p.id} href={`#/${p.id}`} aria-current={page === p.id ? 'page' : undefined}>{p.nom}</a>
          ))}
          <IndicateurQuotas quotas={q.quotas} erreur={q.erreur} />
        </nav>
      </header>
      {/* La Forge reste montée (masquée) pour garder la photo et les maquettes en changeant de page */}
      <div hidden={page !== ''}><Forge /></div>
      {page === 'guide' && <Guide />}
      {page === 'quotas' && <Quotas {...q} />}
    </>
  );
}

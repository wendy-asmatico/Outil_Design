import { useCallback, useEffect, useState } from 'react';
import { lireQuotas } from './utils/api.js';

/** Lit /api/quotas au chargement, toutes les 60 s et après chaque génération (événement « quotas:maj »). */
export default function useQuotas() {
  const [quotas, setQuotas] = useState(null);
  const [erreur, setErreur] = useState('');
  const actualiser = useCallback(async () => {
    try { setQuotas(await lireQuotas()); setErreur(''); } catch (e) { setErreur(e.message); }
  }, []);
  useEffect(() => {
    actualiser();
    const t = setInterval(actualiser, 60_000);
    window.addEventListener('quotas:maj', actualiser);
    return () => { clearInterval(t); window.removeEventListener('quotas:maj', actualiser); };
  }, [actualiser]);
  return { quotas, erreur, actualiser, setQuotas };
}

// Erreurs typées : permettent de savoir s'il faut basculer vers une autre IA.

export class ErreurIA extends Error {
  /**
   * @param {string} message
   * @param {object} o
   * @param {boolean} [o.repli]      true = essayer l'IA suivante (quota, surcharge, réseau)
   * @param {boolean} [o.quota]      true = quota atteint
   * @param {boolean} [o.quotaJour]  true = quota quotidien (inutile de réessayer avant la remise à zéro)
   * @param {number}  [o.status]
   */
  constructor(message, { repli = false, quota = false, quotaJour = false, status = 0 } = {}) {
    super(message);
    this.name = 'ErreurIA';
    Object.assign(this, { repli, quota, quotaJour, status });
  }
}

/** Transforme une réponse HTTP en erreur, en classant les cas de bascule. */
export function erreurHttp(nom, status, message = '', details = '') {
  const m = String(message);
  if (status === 429) {
    const jour = /per.?day|daily|PerDay|par jour|RPD/i.test(m + ' ' + details);
    return new ErreurIA(`${nom} : quota atteint${jour ? ' pour aujourd\'hui' : ''} (${m.slice(0, 160)})`, { repli: true, quota: true, quotaJour: jour, status });
  }
  if (status === 404) {
    return new ErreurIA(`${nom} : modèle introuvable ou plus disponible gratuitement (${m.slice(0, 140)})`, { repli: true, status });
  }
  if (status >= 500 || status === 408) {
    return new ErreurIA(`${nom} : service indisponible (${status}${m ? ' : ' + m.slice(0, 160) : ''})`, { repli: true, status });
  }
  return new ErreurIA(`${nom} ${status} : ${m || 'erreur'}`, { status });
}

/** Erreur réseau (connexion impossible, délai dépassé) : on bascule aussi. */
export function erreurReseau(nom, e) {
  if (e?.name === 'TimeoutError' || e?.name === 'AbortError') return new ErreurIA(`${nom} : délai dépassé`, { repli: true });
  return new ErreurIA(`${nom} : connexion impossible (${e?.cause?.code || e?.message})`, { repli: true });
}
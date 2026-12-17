// Préparation de la photo du croquis dans le navigateur (Canvas).
// Les couleurs sont conservées : seul le papier est ramené au blanc et le contraste étiré.

const COTE_MAX_SOURCE = 2000;
const COTE_MAX_ENVOI = 1568;

/** Charge un fichier image dans un canvas (taille limitée). */
export function chargerFichier(fichier) {
  return new Promise((resolve, reject) => {
    if (!fichier) return reject(new Error('Aucun fichier.'));
    if (/hei[cf]/i.test(fichier.type) || /\.hei[cf]$/i.test(fichier.name || '')) {
      return reject(new Error('Format HEIC non lu par le navigateur : exportez la photo en JPEG (Aperçu > Fichier > Exporter).'));
    }
    if (!fichier.type.startsWith('image/')) return reject(new Error('Ce fichier n\'est pas une image.'));
    const img = new Image();
    const url = URL.createObjectURL(fichier);
    img.onload = () => {
      const k = Math.min(1, COTE_MAX_SOURCE / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible (essayez en JPEG ou PNG).')); };
    img.src = url;
  });
}

/** Rotation de 90° dans le sens horaire. */
export function pivoter(source) {
  const c = document.createElement('canvas');
  c.width = source.height;
  c.height = source.width;
  const x = c.getContext('2d');
  x.translate(c.width, 0);
  x.rotate(Math.PI / 2);
  x.drawImage(source, 0, 0);
  return c;
}

/** Version envoyée à l'IA : redimensionnée, contraste amélioré (facultatif), en JPEG. */
export function preparer(source, ameliorer = true) {
  const k = Math.min(1, COTE_MAX_ENVOI / Math.max(source.width, source.height));
  const c = document.createElement('canvas');
  c.width = Math.round(source.width * k);
  c.height = Math.round(source.height * k);
  const x = c.getContext('2d');
  x.drawImage(source, 0, 0, c.width, c.height);
  if (ameliorer) {
    const d = x.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    const h = new Array(256).fill(0);
    for (let i = 0; i < p.length; i += 4) h[(p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) | 0]++;
    const n = p.length / 4;
    let lo = 0, hi = 255, acc = 0;
    while (acc < n * 0.02 && lo < 255) acc += h[lo++];
    acc = 0;
    while (acc < n * 0.4 && hi > 0) acc += h[hi--];
    const k2 = 255 / Math.max(1, hi - lo);
    const f = (v) => Math.max(0, Math.min(255, (v - lo) * k2));
    for (let i = 0; i < p.length; i += 4) {
      const r = f(p[i]), g = f(p[i + 1]), b = f(p[i + 2]);
      const neutre = Math.max(r, g, b) - Math.min(r, g, b) < 35;
      if (neutre && r * 0.3 + g * 0.59 + b * 0.11 > 195) { p[i] = p[i + 1] = p[i + 2] = 255; }
      else { p[i] = r; p[i + 1] = g; p[i + 2] = b; }
    }
    x.putImageData(d, 0, 0);
  }
  const dataUrl = c.toDataURL('image/jpeg', 0.88);
  return { dataUrl, base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' };
}

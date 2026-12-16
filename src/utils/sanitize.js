// Nettoyage du HTML renvoyé par l'IA, avant affichage dans une iframe.
// Fonctionne dans le navigateur, dans Node et dans un Worker (pur traitement de texte).

/** Retire tout ce qui précède <!DOCTYPE / <html> et ce qui suit </html> (blocs markdown, explications). */
export function extraireHtml(texte = '') {
  const debut = texte.search(/<!doctype|<html/i);
  if (debut < 0) return '';
  let html = texte.slice(debut);
  const fin = html.toLowerCase().lastIndexOf('</html>');
  html = fin >= 0 ? html.slice(0, fin + 7) : html.replace(/```\s*$/, '');
  return html.trim();
}

/**
 * Garde-fou images : toute <img> qui pointe vers une URL externe (http, https, //)
 * est remplacée par un bloc en dégradé. Les SVG inline et les data: URI sont conservés.
 */
export function remplacerImagesExternes(html, couleurs = ['#cbd5e1', '#94a3b8']) {
  const [c1, c2] = [couleurs[0] || '#cbd5e1', couleurs[1] || couleurs[0] || '#94a3b8'];
  return html.replace(/<img\b[^>]*>/gi, (balise) => {
    const src = (balise.match(/\bsrc\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
    if (src && !/^(https?:)?\/\//i.test(src)) return balise; // data:, blob:, chemin local : on garde
    const classe = (balise.match(/\bclass\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
    const alt = (balise.match(/\balt\s*=\s*["']([^"']*)["']/i) || [])[1] || 'Visuel';
    return `<div role="img" aria-label="${alt.replace(/"/g, '&quot;')}" class="${classe}" ` +
      `style="min-height:160px;width:100%;background:linear-gradient(135deg,${c1},${c2});"></div>`;
  });
}

/** Chaîne complète : extraction + garde-fou. */
export function nettoyerHtml(texte, palette = []) {
  return remplacerImagesExternes(extraireHtml(texte), palette);
}

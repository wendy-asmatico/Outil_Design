#!/usr/bin/env node
// Chantier A — Test comparatif à l'aveugle des IA.
// Envoie chaque croquis de test-ia/croquis/ à plusieurs modèles, enregistre les maquettes
// et génère une page de notation à l'aveugle (test-ia/resultats/<date>/comparaison.html).
//
// Exemples :
//   npm run test:ia
//   npm run test:ia -- --modeles gemini-flash,openrouter-gemma --styles tous
//   npm run test:ia -- --modeles gratuit        (Gemini, puis OpenRouter si le quota est atteint)
//   npm run test:ia -- --palette "#1f3a5f,#f2b134" --brief "site d'une boulangerie"
//   npm run test:ia:simulation        (sans clé d'API, pour vérifier que tout fonctionne)
// La page de notation s'ouvre automatiquement à la fin (option --sans-ouvrir pour l'éviter).

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { construirePrompt, STYLES } from '../src/utils/prompts.js';
import { nettoyerHtml } from '../src/utils/sanitize.js';
import { MODELES, CHAINES, generer, cleDisponible, nomDe } from '../server/providers/index.js';
import { nettoyerResultats } from './nettoyer.mjs';
import * as providers from '../server/providers/index.js';
import { chargerEtat, sauverEtat } from '../server/persistance-locale.js';

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, '..');

// ---------- options ----------
const args = process.argv.slice(2);
const opt = (nom, def) => { const i = args.indexOf(`--${nom}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const SIMULER = args.includes('--simuler');
const modelesDemandes = opt('modeles', 'gemini-flash,openrouter-gemma').split(',').map((s) => s.trim()).filter(Boolean);
const stylesOpt = opt('styles', 'classique');
const styles = stylesOpt === 'tous' ? Object.keys(STYLES) : stylesOpt.split(',').map((s) => s.trim());
const palette = opt('palette', '').split(',').map((s) => s.trim()).filter(Boolean);
const brief = opt('brief', '');
const dossierCroquis = opt('dossier', join(ICI, 'croquis'));

// ---------- .env ----------
const env = { ...process.env };
const fichierEnv = join(RACINE, '.env');
if (existsSync(fichierEnv)) {
  for (const ligne of readFileSync(fichierEnv, 'utf8').split(/\r?\n/)) {
    const m = ligne.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !ligne.trim().startsWith('#')) env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
  }
}

// ---------- vérifications ----------
for (const s of styles) if (!STYLES[s]) sortir(`Style inconnu : "${s}". Styles possibles : ${Object.keys(STYLES).join(', ')}, tous`);
for (const m of modelesDemandes) if (!MODELES[m] && !CHAINES[m]) sortir(`Modèle inconnu : "${m}". Possibles : ${[...Object.keys(MODELES), ...Object.keys(CHAINES)].join(', ')}`);
const modeles = modelesDemandes.filter((m) => SIMULER || cleDisponible(m, env));
const ignores = modelesDemandes.filter((m) => !modeles.includes(m));
if (ignores.length) console.warn(`⚠ Clé manquante, modèles ignorés : ${ignores.join(', ')} (voir .env.example)`);
if (!modeles.length) sortir('Aucun modèle utilisable. Renseignez vos clés dans un fichier .env (copie de .env.example), ou lancez npm run test:ia:simulation.');

const EXT = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const fichiers = existsSync(dossierCroquis) ? readdirSync(dossierCroquis).filter((f) => !f.startsWith('.')) : [];
for (const f of fichiers) if (/\.hei[cf]$/i.test(f)) console.warn(`⚠ ${f} ignoré : convertissez les photos HEIC en JPEG.`);
const croquis = fichiers.filter((f) => EXT[extname(f).toLowerCase()]).sort();
if (!croquis.length && !SIMULER) sortir(`Aucun croquis trouvé. Déposez des photos (JPEG, PNG, WebP) dans ${dossierCroquis}`);

// ---------- préparation des images ----------
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('ℹ sharp non installé (npm install) : les photos sont envoyées sans redimensionnement.'); }

async function preparer(chemin) {
  const brut = readFileSync(chemin);
  if (sharp) {
    const buf = await sharp(brut).rotate().resize(1568, 1568, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    return { base64: buf.toString('base64'), mimeType: 'image/jpeg', buf };
  }
  if (brut.length > 4.5 * 1024 * 1024) console.warn(`⚠ ${basename(chemin)} dépasse 4,5 Mo : réduisez-la ou installez sharp.`);
  return { base64: brut.toString('base64'), mimeType: EXT[extname(chemin).toLowerCase()], buf: brut };
}

// ---------- simulation ----------
function simulation(id, style) {
  const teinte = Math.floor(Math.random() * 360);
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><script src="https://cdn.tailwindcss.com"></script></head>
<body class="font-sans"><header class="flex justify-between p-6" style="background:hsl(${teinte} 60% 25%);color:#fff"><b>Maquette simulée</b><nav class="space-x-6"><a>Accueil</a><a>Services</a><a>Contact</a></nav></header>
<section class="grid grid-cols-2 gap-8 p-16"><div><h1 class="text-5xl font-bold mb-4">Style ${STYLES[style].nom}</h1><p class="text-lg text-gray-600">Page de test générée sans appel d'IA, pour vérifier le script et la page de notation.</p></div>
<div style="height:280px;background:linear-gradient(135deg,hsl(${teinte} 70% 60%),hsl(${(teinte + 60) % 360} 70% 50%))" class="rounded-xl"></div></section></body></html>`;
  const reel = CHAINES[id] ? CHAINES[id][0] : id;
  return { texte: html, tokensEntree: 2400 + Math.round(Math.random() * 300), tokensSortie: 4000 + Math.round(Math.random() * 4000), tronque: false, ms: 8000 + Math.round(Math.random() * 30000), cout: 0, modele: reel, nomModele: nomDe(reel) };
}

// ---------- exécution ----------
const [jour, heure] = new Date().toLocaleString('sv-SE').split(' ');
const [hh, mm, ss] = heure.split(':');
const stamp = `${jour}_${hh}h${mm}m${ss}s`; // ex. 2026-12-17_10h51m23s
const SORTIE = join(ICI, 'resultats', stamp + (SIMULER ? '_simulation' : ''));
mkdirSync(join(SORTIE, 'pages'), { recursive: true });
mkdirSync(join(SORTIE, 'croquis'), { recursive: true });

const liste = croquis.length ? croquis : ['(exemple simulé)'];
console.log(`\n${liste.length} croquis × ${styles.length} style(s) × ${modeles.length} modèle(s) = ${liste.length * styles.length * modeles.length} maquettes${SIMULER ? ' (simulation)' : ''}\n`);

if (!SIMULER) chargerEtat(providers); // reprend les quotas déjà consommés aujourd'hui (partagé avec l'interface)
const LETTRES = 'ABCDEFGH';
const melanger = (t) => t.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const resultats = [];

for (const [ci, fichier] of liste.entries()) {
  const nomCroquis = `croquis-${ci + 1}`;
  let image = null;
  if (croquis.length) {
    image = await preparer(join(dossierCroquis, fichier));
    writeFileSync(join(SORTIE, 'croquis', `${nomCroquis}.jpg`), image.buf);
  }
  for (const style of styles) {
    const prompt = construirePrompt({ style, palette, brief });
    const ordre = melanger(modeles); // lettres attribuées au hasard : test à l'aveugle
    process.stdout.write(`• ${fichier} — ${STYLES[style].nom} … `);
    const reps = await Promise.allSettled(ordre.map((id) => SIMULER
      ? Promise.resolve(simulation(id, style))
      : generer(id, { env, imageBase64: image.base64, mimeType: image.mimeType, prompt, signal: AbortSignal.timeout(240000) },
          { onRepli: (m, e) => process.stdout.write(`\n    ↪ ${nomDe(m)} indisponible (${e.message.slice(0, 90)}), bascule… `) })));
    reps.forEach((r, i) => {
      const id = ordre[i], lettre = LETTRES[i];
      const page = `pages/${nomCroquis}-${style}-${lettre}.html`;
      const base = { croquis: nomCroquis, fichier, style, lettre, demande: id, modele: id, nomModele: nomDe(id), page };
      if (r.status === 'fulfilled') {
        const html = nettoyerHtml(r.value.texte, palette);
        writeFileSync(join(SORTIE, page), html || '<p>Réponse sans HTML exploitable.</p>');
        const v = r.value;
        const nomReel = (v.nomModele || base.nomModele) + (v.modeleReel && v.modele === 'openrouter-auto' ? ` → ${v.modeleReel}` : '');
        resultats.push({ ...base, modele: v.modele || id, nomModele: nomReel, replis: v.replis || [], ok: !!html, ms: v.ms, tokensEntree: v.tokensEntree, tokensSortie: v.tokensSortie, cout: v.cout, tronque: v.tronque });
      } else {
        writeFileSync(join(SORTIE, page), `<p style="font:16px sans-serif;padding:2rem;color:#b3261e">Échec : ${String(r.reason?.message || r.reason).replace(/</g, '&lt;')}</p>`);
        resultats.push({ ...base, ok: false, erreur: String(r.reason?.message || r.reason) });
      }
    });
    const ok = reps.filter((r) => r.status === 'fulfilled').length;
    console.log(`${ok}/${reps.length} ok`);
    reps.forEach((r, i) => r.status === 'rejected' && console.log(`    ✗ ${nomDe(ordre[i])} : ${r.reason?.message || r.reason}`));
  }
}

// ---------- bilan console ----------
console.log('\nBilan par modèle (coûts estimés à partir des tokens et des prix de server/providers/index.js) :');
const nomsReels = [...new Set(resultats.map((x) => x.nomModele))];
const lignes = nomsReels.map((nom) => {
  const r = resultats.filter((x) => x.nomModele === nom);
  const okk = r.filter((x) => x.ok);
  const moy = (k) => okk.length ? okk.reduce((s, x) => s + x[k], 0) / okk.length : 0;
  return {
    'Modèle': nom,
    'Réussites': `${okk.length}/${r.length}`,
    'Temps moyen': `${(moy('ms') / 1000).toFixed(1)} s`,
    'Coût / maquette': SIMULER ? '—' : `${moy('cout').toFixed(4)} $`,
    'Coût / croquis (3 styles)': SIMULER ? '—' : `${(moy('cout') * 3).toFixed(3)} $`,
    'Tronquées': r.filter((x) => x.tronque).length,
  };
});
const nbReplis = resultats.filter((x) => x.replis?.length).length;
if (nbReplis) console.log(`↪ ${nbReplis} maquette(s) générée(s) après bascule vers une IA de secours.`);
console.table(lignes);

if (!SIMULER) sauverEtat(providers);
writeFileSync(join(SORTIE, 'resultats.json'), JSON.stringify({ date: stamp, simulation: SIMULER, palette, brief, styles, modeles, resultats }, null, 2));
writeFileSync(join(SORTIE, 'comparaison.html'), pageComparaison({ id: stamp, simulation: SIMULER, styles, resultats, avecImages: !!croquis.length }));
const anciens = nettoyerResultats(10); // garde les 10 tests les plus récents
if (anciens) console.log(`🧹 ${anciens} ancien(s) dossier(s) de résultats supprimé(s) (les 10 plus récents sont gardés).`);
const pageNotation = join(SORTIE, 'comparaison.html');
console.log(`\n✓ Page de notation : ${pageNotation}\n`);
// Ouverture automatique dans le navigateur (désactivable avec --sans-ouvrir)
if (!args.includes('--sans-ouvrir')) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const opts = process.platform === 'win32' ? ['/c', 'start', '', pageNotation] : [pageNotation];
  try { spawn(cmd, opts, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch {}
}

function sortir(msg) { console.error(`\n✗ ${msg}\n`); process.exit(1); }

// ---------- page de notation à l'aveugle ----------
function pageComparaison(donnees) {
  const json = JSON.stringify(donnees).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Test comparatif à l'aveugle — ${donnees.id}</title>
<style>
:root{--ink:#141414;--soft:#5c5c58;--plane:#ecece8;--line:#c9c9c3;--acc:#ffe600}
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;color:var(--ink);background:#fff}
header{padding:28px 24px 12px;max-width:1500px;margin:auto}h1{margin:0 0 6px;font-size:30px}header p{margin:0;color:var(--soft);max-width:75ch}
.bar{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--line);padding:10px 24px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
button{font:inherit;min-height:42px;padding:0 16px;border:1px solid var(--line);border-radius:8px;background:#fff;cursor:pointer}
#rev{background:var(--acc);border-color:var(--acc);font-weight:600}
main{max-width:1500px;margin:auto;padding:0 24px 60px}
section{margin-top:32px;border-top:3px solid var(--ink);padding-top:16px}
.tete{display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap}.tete img{width:260px;border-radius:6px;border:1px solid var(--line)}
h2{margin:0;font-size:22px}h3{margin:22px 0 10px;font-size:17px}
.grille{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}
.carte{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--plane)}
.carte .haut{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font-weight:600}
.modele{font-weight:400;color:var(--soft);font-size:14px}
.vue{height:460px;overflow:auto;background:#fff;position:relative}.vue div{position:relative}
.vue iframe{position:absolute;top:0;left:0;width:1280px;height:3200px;border:0;transform-origin:0 0;background:#fff}
.notes{display:flex;gap:12px;flex-wrap:wrap;padding:10px 12px;align-items:center;font-size:14px}
select{font:inherit;min-height:38px;border-radius:6px;border:1px solid var(--line);padding:0 8px}
.meta{font-size:13px;color:var(--soft);padding:0 12px 10px;display:none}
.revele .meta,.revele .modele{display:block}.modele{display:none}
table{border-collapse:collapse;margin-top:12px;width:100%;max-width:900px}th,td{border:1px solid var(--line);padding:8px 10px;text-align:left}th{background:var(--ink);color:#fff}
#bilan{display:none}.revele #bilan{display:block}
a{color:inherit}
</style></head>
<body>
<header>
  <h1>Test comparatif à l'aveugle</h1>
  <p>${donnees.simulation ? '<b>Simulation</b> : maquettes factices, aucun appel d\'IA. ' : ''}Notez chaque maquette sans savoir quel modèle l'a produite : <b>fidélité</b> au croquis et qualité du <b>design</b>, de 1 à 5. Les notes sont gardées dans ce navigateur. Quand tout est noté, cliquez sur « Révéler les modèles ».</p>
</header>
<div class="bar"><button id="rev">Révéler les modèles</button><button id="copier">Copier les notes (JSON)</button><span id="etat" style="color:var(--soft);font-size:14px"></span></div>
<main id="main"></main>
<script>
{
const D=${json};
const cle='notes-'+D.id;let notes={};try{notes=JSON.parse(localStorage.getItem(cle)||'{}')}catch(e){}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groupes={};D.resultats.forEach(r=>{(groupes[r.croquis]??={fichier:r.fichier,styles:{}}).styles[r.style]??=[];groupes[r.croquis].styles[r.style].push(r)});
const opts=(k,v)=>'<option value="">'+k+' –</option>'+[1,2,3,4,5].map(n=>'<option'+(v==n?' selected':'')+'>'+n+'</option>').join('');
const nomsStyles={classique:'Classique',alternatif:'Alternatif',original:'Original'};
document.getElementById('main').innerHTML=Object.entries(groupes).map(([c,g])=>
 '<section><div class="tete">'+(D.avecImages?'<img src="croquis/'+c+'.jpg" alt="Croquis">':'')+'<div><h2>'+esc(c)+'</h2><div class="modele" style="display:block">'+esc(g.fichier)+'</div></div></div>'+
 Object.entries(g.styles).map(([s,rs])=>'<h3>Style '+esc(nomsStyles[s]||s)+'</h3><div class="grille">'+
  rs.sort((a,b)=>a.lettre.localeCompare(b.lettre)).map(r=>{const k=r.page,n=notes[k]||{};
   return '<div class="carte"><div class="haut"><span>Maquette '+r.lettre+' <span class="modele">'+esc(r.nomModele)+'</span></span><a href="'+esc(r.page)+'" target="_blank">Ouvrir en grand ↗</a></div>'+
   '<div class="vue"><div><iframe sandbox="allow-scripts" src="'+esc(r.page)+'" loading="lazy" title="Maquette '+r.lettre+'"></iframe></div></div>'+
   '<div class="notes"><label>Fidélité <select data-k="'+esc(k)+'" data-c="f">'+opts('note',n.f)+'</select></label><label>Design <select data-k="'+esc(k)+'" data-c="d">'+opts('note',n.d)+'</select></label></div>'+
   '<div class="meta">'+(r.ok?((r.ms/1000).toFixed(1)+' s · '+r.tokensSortie+' tokens en sortie'+(D.simulation?'':' · '+r.cout.toFixed(4)+' $')+(r.tronque?' · <b>tronquée</b>':'')):'<b>Échec</b> : '+esc(r.erreur||'réponse vide'))+'</div></div>'}).join('')+'</div>').join('')+'</section>').join('')+
 '<section id="bilan"><h2>Bilan par modèle</h2><div id="tab"></div></section>';
function ajuster(){document.querySelectorAll('.vue').forEach(v=>{const s=v.clientWidth/1280,f=v.querySelector('iframe');f.style.transform='scale('+s+')';v.firstChild.style.height=(3200*s)+'px'})}
new ResizeObserver(ajuster).observe(document.body);ajuster();
function compter(){const n=Object.values(notes).filter(x=>x.f&&x.d).length;document.getElementById('etat').textContent=n+' / '+D.resultats.length+' maquettes notées'}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset.k)return;(notes[t.dataset.k]??={})[t.dataset.c]=t.value?+t.value:undefined;try{localStorage.setItem(cle,JSON.stringify(notes))}catch(_){}compter()});
document.getElementById('rev').addEventListener('click',()=>{const on=document.body.classList.toggle('revele');document.getElementById('rev').textContent=on?'Masquer les modèles':'Révéler les modèles';if(on)bilan()});
document.getElementById('copier').addEventListener('click',async()=>{const out=D.resultats.map(r=>({...r,fidelite:notes[r.page]?.f??null,design:notes[r.page]?.d??null}));try{await navigator.clipboard.writeText(JSON.stringify(out,null,2));document.getElementById('etat').textContent='Notes copiées.'}catch(e){document.getElementById('etat').textContent='Copie refusée par le navigateur.'}});
function bilan(){const ms=[...new Set(D.resultats.map(r=>r.nomModele))];
 const lignes=ms.map(m=>{const rs=D.resultats.filter(r=>r.nomModele===m),ok=rs.filter(r=>r.ok);const moy=a=>a.length?(a.reduce((s,x)=>s+x,0)/a.length):null;
  const f=moy(rs.map(r=>notes[r.page]?.f).filter(Boolean)),d=moy(rs.map(r=>notes[r.page]?.d).filter(Boolean)),t=moy(ok.map(r=>r.ms)),c=moy(ok.map(r=>r.cout));
  return '<tr><td>'+esc(m)+'</td><td>'+(f?f.toFixed(2):'–')+'</td><td>'+(d?d.toFixed(2):'–')+'</td><td>'+(t?(t/1000).toFixed(1)+' s':'–')+'</td><td>'+(D.simulation||c==null?'–':(c*3).toFixed(3)+' $')+'</td><td>'+ok.length+'/'+rs.length+'</td></tr>'}).join('');
 document.getElementById('tab').innerHTML='<table><tr><th>Modèle</th><th>Fidélité moy.</th><th>Design moy.</th><th>Temps moyen</th><th>Coût / croquis (3 styles)</th><th>Réussites</th></tr>'+lignes+'</table>'}
compter();
}
</script>
</body></html>`;
}

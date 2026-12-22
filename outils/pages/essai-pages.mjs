#!/usr/bin/env node
// Tee Line : essaie les quatre pages d'information de la bêta dans un vrai navigateur, sur un écran de téléphone.
//   node outils/pages/essai-pages.mjs                      (Playwright : NODE_PATH et PLAYWRIGHT_BROWSERS_PATH comme pour les planches)
//   node outils/pages/essai-pages.mjs <racine d'une copie du dépôt> <dossier où garder les photos>
// Pour chaque page : le français est mot pour mot celui de la page de l'app principale ; l'anglais s'affiche quand l'app
// est en anglais, sans texte qui dépasse ; le lien vers la version française et son retour marchent sans toucher à la
// langue gardée de l'app ; ‹ revient à la page d'avant ; sans script, la page reste en français.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const RACINE = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..'));
const SORTIE = process.argv[3] ? path.resolve(process.argv[3]) : null;      // sans dossier, pas de photos
const photo = async (p, nom, entiere) => { if (SORTIE) { fs.mkdirSync(path.dirname(`${SORTIE}/${nom}`), { recursive: true }); await p.screenshot({ path: `${SORTIE}/${nom}`, quality: 82, type: 'jpeg', fullPage: !!entiere }); } };
const PAGES = ['credits', 'mentions-legales', 'confidentialite', 'conditions'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const serveur = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RACINE, p);
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('absent'); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${serveur.address().port}`;
const nav = await chromium.launch();
const bilan = { erreurs: [], notes: [] };
const dire = (m) => { bilan.erreurs.push(m); console.log('ERREUR  ' + m); };
const propre = s => s.replace(/\s+/g, ' ').trim();
// le texte qu'un joueur peut lire, toutes les rubriques ouvertes
const lire = p => p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.body.innerText; });

async function ouvrir(dossier, page, { langue, locale = 'fr-FR', js = true } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, locale, javaScriptEnabled: js });
  if (langue) await ctx.addInitScript(l => { try { localStorage.setItem('tee.langue', l); } catch (e) {} }, langue);
  const p = await ctx.newPage();
  const soucis = [];
  p.on('pageerror', e => soucis.push('script : ' + e.message));
  p.on('console', m => { if (m.type() === 'error') soucis.push('console : ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) soucis.push(r.status() + ' ' + r.url().replace(BASE, '')); });
  await p.goto(`${BASE}/${dossier}${page}.html`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  return { ctx, p, soucis };
}

for (const page of PAGES) {
  // 1. la page de l'app principale (français seul) : le texte de référence
  const r = await ouvrir('', page); const ref = propre(await lire(r.p)); await r.ctx.close();

  // 2. la bêta, téléphone français : le même texte, mot pour mot
  const f = await ouvrir('beta/', page);
  const etatF = await f.p.evaluate(() => ({ lang: document.documentElement.lang, titre: document.title, large: document.documentElement.scrollWidth }));
  await photo(f.p, `fr/${page}-ouverture.jpg`);
  const txtF = propre(await lire(f.p));
  await photo(f.p, `fr/${page}.jpg`, true);
  if (txtF !== ref) dire(`${page} : le français de la bêta n'est pas celui de l'app principale`);
  if (etatF.lang !== 'fr' || etatF.large > 393) dire(`${page} fr : lang=${etatF.lang}, largeur ${etatF.large}`);
  if (f.soucis.length) dire(`${page} fr : ${f.soucis.join(' ; ')}`);
  await f.ctx.close();

  // 3. la bêta, anglais choisi au globe
  const e = await ouvrir('beta/', page, { langue: 'en' });
  const etatE = await e.p.evaluate(() => ({ lang: document.documentElement.lang, titre: document.title, large: document.documentElement.scrollWidth }));
  await photo(e.p, `en/${page}-ouverture.jpg`);
  const txtE = propre(await lire(e.p));
  await photo(e.p, `en/${page}.jpg`, true);
  if (etatE.lang !== 'en' || etatE.large > 393) dire(`${page} en : lang=${etatE.lang}, largeur ${etatE.large}`);
  if (txtE === txtF) dire(`${page} en : la page est restée en français`);
  if (e.soucis.length) dire(`${page} en : ${e.soucis.join(' ; ')}`);
  // des restes de français dans l'anglais ? (lettres accentuées, petits mots)
  const restes = txtE.split(/(?<=[.:;!?])\s+/).filter(s => /[àâçéèêëîïôùûœ]|\b(les|des|est|vous|votre|vos|avec|dans|pour|sont|une)\b/i.test(s));
  bilan.notes.push({ page, titres: [etatF.titre, etatE.titre], mots: [txtF.split(' ').length, txtE.split(' ').length], restes });
  // le lien vers la version française, puis son retour (les trois pages qui engagent)
  const voir = e.p.locator('[data-lg=en] [data-voir=fr]');
  if (await voir.count()) {
    await voir.click();
    const apres = await e.p.evaluate(() => ({ lang: document.documentElement.lang, titre: document.title, y: scrollY }));
    const txt = propre(await e.p.evaluate(() => document.body.innerText));
    const retour = e.p.locator('[data-lg=fr] [data-voir=en]');
    if (apres.lang !== 'fr' || !(await retour.isVisible()) || !txt.includes('Back to the English translation')) dire(`${page} : le lien vers le français ne montre pas le français avec son retour`);
    await retour.click();
    const fin = await e.p.evaluate(() => document.documentElement.lang);
    if (fin !== 'en' || propre(await e.p.evaluate(() => document.body.innerText)) !== txtE) dire(`${page} : le retour à l'anglais ne rend pas la page anglaise`);
    const garde = await e.p.evaluate(() => localStorage.getItem('tee.langue'));
    if (garde !== 'en') dire(`${page} : le lien a changé la langue gardée de l'app (${garde})`);
  } else if (page !== 'credits') dire(`${page} en : pas de lien vers la version française`);
  // ‹ : revient à la page d'avant
  const avant = page === 'credits' ? 'conditions' : 'credits';
  await e.p.goto(`${BASE}/beta/${avant}.html`); await e.p.goto(`${BASE}/beta/${page}.html`);
  await e.p.locator('[data-lg=en] .back').click(); await e.p.waitForURL(`**/beta/${avant}.html`, { timeout: 8000 });
  await e.ctx.close();

  // 4. sans script : le français, et lui seul
  const s = await ouvrir('beta/', page, { js: false });
  const vus = await s.p.locator('[data-lg]').evaluateAll(l => l.filter(x => x.offsetParent !== null || x.getClientRects().length).map(x => x.getAttribute('data-lg')));
  if (vus.join() !== 'fr') dire(`${page} sans script : blocs montrés = ${vus.join()}`);
  await s.ctx.close();

  // 5. téléphone britannique sans choix : ce que décide langue.js de cette copie
  const g = await ouvrir('beta/', page, { locale: 'en-GB' });
  bilan.notes[bilan.notes.length - 1].britannique = await g.p.evaluate(() => document.documentElement.getAttribute('data-page'));
  await g.ctx.close();
}
await nav.close(); serveur.close();
if (SORTIE) fs.writeFileSync(`${SORTIE}/bilan.json`, JSON.stringify(bilan, null, 1));
for (const n of bilan.notes) {
  console.log(`\n${n.page} : « ${n.titres[0]} » / « ${n.titres[1]} », ${n.mots[0]} mots en français, ${n.mots[1]} en anglais, téléphone britannique sans choix → ${n.britannique}`);
  for (const r of n.restes) console.log('   à relire : ' + r.slice(0, 200));
}
console.log(bilan.erreurs.length ? `\n${bilan.erreurs.length} erreur(s).` : '\nAucune erreur.');
process.exit(bilan.erreurs.length ? 1 : 0);

#!/usr/bin/env node
// Tee Line : l'app choisit-elle bien sa langue et ses unités d'après le téléphone ?
//
//   node essai-telephone.mjs                    essaie la copie de l'app de ce dépôt
//   node essai-telephone.mjs --app <racine>     une autre copie (une autre branche)
//
// L'outil ouvre l'accueil sur des téléphones simulés (langues et région du navigateur) et compare ce que l'app affiche avec la
// règle écrite en tête de beta/langue.js :
//   1. le choix du joueur (dans les Réglages, ou ?langue= dans l'adresse) passe avant tout ;
//   2. sinon la première langue du téléphone qui est le français ou une langue traduite ; aucune : l'anglais ;
//   3. sans choix du joueur, les distances partent en yards quand la région du téléphone est GB, IE ou US ;
//   4. l'app iPhone et l'app Android suivent le téléphone comme un navigateur.
// Rien ne sort de l'ordinateur : l'app est servie en local, le réseau est coupé. Playwright doit être installé sur la machine
// (voir planches.mjs). L'outil sort en erreur s'il trouve un écart.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { RACINE } from './commun.mjs';

const opt = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DEPOT = path.resolve(opt('--app') || RACINE);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const serveur = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DEPOT, p);
  if (!f.startsWith(DEPOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('absent'); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
const APP = `http://127.0.0.1:${serveur.address().port}/beta/`;

const { chromium } = createRequire(import.meta.url)('playwright');
const nav = await chromium.launch();
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
let ecarts = 0, essais = 0;

// un téléphone : ses langues dans l'ordre de ses réglages (la première donne aussi sa région), et ce qu'il a déjà en mémoire
async function telephone({ langues, memoire = {}, natif = '' }) {
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: langues[0], timezoneId: 'Europe/Paris', serviceWorkers: 'block',
    userAgent: IPHONE });
  await ctx.route(/supabase\.co|open-meteo\.com|api\.met\.no|teeline\.eu/, r => r.abort('internetdisconnected'));
  await ctx.addInitScript(([L, M, natif]) => {
    Object.defineProperty(Navigator.prototype, 'languages', { get: () => L });
    if (natif) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => natif };   // l'app iPhone ou Android, vue de la page
    try { sessionStorage.setItem('tee.suite', '1'); if (!sessionStorage.getItem('essai.vu')) { sessionStorage.setItem('essai.vu', '1'); sessionStorage.setItem('tee.lance', '1'); for (const [k, v] of Object.entries(M)) localStorage.setItem(k, v); } } catch (e) {}
  }, [langues, { 'tee.bienvenue': '2', ...memoire }, natif]);   // la bienvenue de ce lancement est déjà passée
  const page = await ctx.newPage();
  const ouvrir = async (suite = '') => { await page.goto(APP + suite, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.TeeL && window.TeeU); };
  // ce que l'app a décidé : langue, langue gardée, unités
  const lire = () => page.evaluate(() => ({ langue: TeeL.langue, page: document.documentElement.lang, gardee: localStorage.getItem('tee.langue'), choisie: TeeL.choisie, region: TeeL.region,
    yards: TeeU.yd, unites: [TeeU.u, TeeU.uk, TeeU.uv].join(' ') }));
  return { ctx, page, ouvrir, lire, fermer: () => ctx.close() };
}
function verifier(nom, vu, attendu) {
  essais++;
  const faux = Object.entries(attendu).filter(([k, v]) => vu[k] !== v);
  if (faux.length) { ecarts++; console.log(`ÉCART  ${nom} : ${faux.map(([k, v]) => `${k} = ${JSON.stringify(vu[k])}, attendu ${JSON.stringify(v)}`).join(' ; ')}`); }
  else console.log(`ok     ${nom} : ${vu.langue}, ${vu.unites}`);
}
const M = 'm km km/h', YD = 'yd mi mph';

/* ---------- 1. sans choix du joueur : la langue et la région du téléphone ---------- */
for (const [nom, langues, langue, unites] of [
  ['téléphone français', ['fr-FR'], 'fr', M],
  ['téléphone suisse romand', ['fr-CH', 'de-CH'], 'fr', M],
  ['téléphone québécois', ['fr-CA', 'en-CA'], 'fr', M],
  ['téléphone britannique', ['en-GB'], 'en', YD],
  ['téléphone irlandais', ['en-IE'], 'en', YD],
  ['téléphone américain', ['en-US'], 'en', YD],
  ['téléphone australien', ['en-AU'], 'en', M],
  ['téléphone allemand', ['de-DE'], 'de', M],
  ['téléphone allemand, anglais en second', ['de-DE', 'en-GB'], 'de', M],
  ['téléphone autrichien', ['de-AT'], 'de', M],
  ['téléphone suisse alémanique', ['de-CH', 'fr-CH'], 'de', M],
  ['téléphone espagnol, français en second', ['es-ES', 'fr-FR'], 'es', M],
  ['téléphone mexicain', ['es-MX'], 'es', M],
  ['téléphone américain réglé en espagnol', ['es-US'], 'es', YD],
  ['téléphone italien', ['it-IT'], 'it', M],
  ['téléphone tessinois', ['it-CH', 'de-CH'], 'it', M],
  // une langue que l'app ne parle pas : la suivante du téléphone si l'app la parle, sinon l'anglais
  ['téléphone néerlandais', ['nl-NL'], 'en', M],
  ['téléphone néerlandais, français en second', ['nl-NL', 'fr-FR'], 'fr', M],
  ['téléphone portugais, espagnol en second', ['pt-PT', 'es-ES'], 'es', M],
  ['téléphone en français réglé sur le Royaume-Uni', ['fr-GB'], 'fr', YD],
]) {
  const t = await telephone({ langues }); await t.ouvrir();
  verifier(nom, await t.lire(), { langue, page: langue, gardee: null, choisie: false, unites });
  await t.fermer();
}

/* ---------- 2. le choix du joueur passe avant le téléphone ---------- */
{ const t = await telephone({ langues: ['en-GB'], memoire: { 'tee.langue': 'fr' } }); await t.ouvrir();
  verifier('téléphone britannique, français choisi dans les Réglages', await t.lire(), { langue: 'fr', gardee: 'fr', choisie: true, unites: YD }); await t.fermer(); }
{ const t = await telephone({ langues: ['fr-FR'], memoire: { 'tee.langue': 'en' } }); await t.ouvrir();
  verifier('téléphone français, anglais choisi dans les Réglages', await t.lire(), { langue: 'en', gardee: 'en', choisie: true, unites: M }); await t.fermer(); }
for (const code of ['de', 'es', 'it']) { const t = await telephone({ langues: ['fr-FR'], memoire: { 'tee.langue': code } }); await t.ouvrir();
  verifier(`téléphone français, ${code} choisi dans les Réglages`, await t.lire(), { langue: code, page: code, gardee: code, choisie: true, unites: M }); await t.fermer(); }
{ const t = await telephone({ langues: ['fr-FR'], memoire: { 'tee.langue': 'xx' } }); await t.ouvrir();
  verifier('téléphone français, langue gardée inconnue', await t.lire(), { langue: 'fr', choisie: false }); await t.fermer(); }
{ const t = await telephone({ langues: ['fr-FR'] });
  await t.ouvrir('?langue=en'); verifier('téléphone français, ?langue=en', await t.lire(), { langue: 'en', gardee: 'en' });
  await t.ouvrir(); verifier('… puis sans rien dans l’adresse : le choix est gardé', await t.lire(), { langue: 'en', gardee: 'en' });
  await t.ouvrir('?langue=auto'); verifier('… puis ?langue=auto : retour au téléphone', await t.lire(), { langue: 'fr', gardee: null, choisie: false });
  await t.fermer(); }
{ const t = await telephone({ langues: ['en-GB'] });
  await t.ouvrir('?langue=fr'); verifier('téléphone britannique, ?langue=fr', await t.lire(), { langue: 'fr', gardee: 'fr' });
  await t.fermer(); }
// les Réglages (le carré en haut à droite) : Affichage, puis la ligne « Langue » ouvre la page des langues ; le choix y est gardé, le français aussi
{ const t = await telephone({ langues: ['en-GB'] }); await t.ouvrir();
  const carre = t.page.locator('#pick .acctBtn');
  // après le choix la page se recharge et les Réglages s'y rouvrent seuls, sur la page des langues : on n'ouvre que ce qui est fermé
  const choisir = async code => { if (!await t.page.locator('#acc').isVisible()) await carre.click();
    const langues = t.page.locator('#accBody [data-q="lg"]').first(), ligne = t.page.locator('#accLg');
    if (!await langues.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) {
      if (!await ligne.isVisible()) await t.page.locator('#accAff').click();
      await ligne.click(); await langues.waitFor({ state: 'visible', timeout: 15000 }); }
    await Promise.all([t.page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }), t.page.locator(`#accBody [data-q="lg"][data-v="${code}"]`).click()]); await t.page.waitForFunction(() => window.TeeL && window.TeeU); };
  try {
    await carre.waitFor({ state: 'visible', timeout: 30000 });
    await choisir('fr'); verifier('téléphone britannique, français touché dans les Réglages', await t.lire(), { langue: 'fr', gardee: 'fr', choisie: true });
    await t.page.locator('#acc').waitFor({ state: 'visible', timeout: 30000 });
    await choisir('en'); verifier('… puis English touché dans les Réglages', await t.lire(), { langue: 'en', gardee: 'en', choisie: true });
    for (const [code, nom] of [['de', 'Deutsch'], ['es', 'Español'], ['it', 'Italiano']]) {
      await t.page.locator('#acc').waitFor({ state: 'visible', timeout: 30000 });
      await choisir(code); verifier(`… puis ${nom} touché dans les Réglages`, await t.lire(), { langue: code, page: code, gardee: code, choisie: true }); }
  } catch (e) { essais++; ecarts++; console.log(`ÉCART  la langue dans les Réglages : ${String(e.message || e).split('\n')[0]}`); }
  await t.fermer(); }

/* ---------- 3. le réglage Mètres / Yards du joueur passe avant la région ---------- */
{ const t = await telephone({ langues: ['en-GB'], memoire: { 'tee.unite': 'm' } }); await t.ouvrir();
  verifier('téléphone britannique, mètres choisis dans les Réglages', await t.lire(), { langue: 'en', unites: M }); await t.fermer(); }
{ const t = await telephone({ langues: ['fr-FR'], memoire: { 'tee.unite': 'yd' } }); await t.ouvrir();
  verifier('téléphone français, yards choisis dans les Réglages', await t.lire(), { langue: 'fr', unites: YD }); await t.fermer(); }

/* ---------- 4. l'app iPhone et l'app Android suivent le téléphone, comme un navigateur ---------- */
{ const t = await telephone({ langues: ['en-GB'], natif: 'ios' }); await t.ouvrir();
  verifier('app iPhone, iPhone britannique : anglais', await t.lire(), { langue: 'en', gardee: null, unites: YD }); await t.fermer(); }
{ const t = await telephone({ langues: ['fr-FR'], natif: 'ios' }); await t.ouvrir();
  verifier('app iPhone, iPhone français : français', await t.lire(), { langue: 'fr', gardee: null, unites: M }); await t.fermer(); }
{ const t = await telephone({ langues: ['de-DE'], natif: 'ios' }); await t.ouvrir();
  verifier('app iPhone, iPhone allemand : allemand', await t.lire(), { langue: 'de', gardee: null, unites: M }); await t.fermer(); }
{ const t = await telephone({ langues: ['nl-NL'], natif: 'ios' }); await t.ouvrir();
  verifier('app iPhone, iPhone néerlandais : anglais', await t.lire(), { langue: 'en', gardee: null, unites: M }); await t.fermer(); }
{ const t = await telephone({ langues: ['de-DE'], natif: 'ios', memoire: { 'tee.langue': 'fr' } }); await t.ouvrir();
  verifier('app iPhone, iPhone allemand, français choisi dans les Réglages', await t.lire(), { langue: 'fr', gardee: 'fr', unites: M }); await t.fermer(); }
{ const t = await telephone({ langues: ['en-GB'], natif: 'android' }); await t.ouvrir();
  verifier('app Android, téléphone britannique : anglais', await t.lire(), { langue: 'en', gardee: null, unites: YD }); await t.fermer(); }
{ const t = await telephone({ langues: ['it-IT'], natif: 'android' }); await t.ouvrir();
  verifier('app Android, téléphone italien : italien', await t.lire(), { langue: 'it', gardee: null, unites: M }); await t.fermer(); }

await nav.close(); serveur.close();
console.log(ecarts ? `\n${ecarts} écart(s) sur ${essais} essais.` : `\nLes ${essais} essais donnent la langue et les unités attendues.`);
process.exit(ecarts ? 1 : 0);

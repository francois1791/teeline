#!/usr/bin/env node
// Tee Line : parcourt l'app écran par écran, dans chaque langue, et photographie chaque écran.
//
//   node planches.mjs                         français puis anglais, tous les écrans, dans ./planches-sortie
//   node planches.mjs --langues fr            une seule langue
//   node planches.mjs --ecrans accueil,partie seulement ces parcours d'écrans (voir planches-ecrans.mjs)
//   node planches.mjs --sortie <dossier>      où ranger les photos et le rapport
//   node planches.mjs --app <racine du dépôt> travaille sur une autre copie de l'app (une autre branche)
//   node planches.mjs --echelle 1             photos plus légères (2 par défaut : netteté d'un iPhone)
//   node planches.mjs --telephone en-GB       le passage de cette langue se fait sur un téléphone réglé ainsi, sans choix dans les Réglages :
//                                             l'app doit prendre la langue toute seule, et ses unités (yards, miles, mph au Royaume-Uni) ;
//                                             un téléphone dans une langue que l'app n'a pas (de-DE) : c'est le passage anglais qui le prend
//   node planches.mjs --comparer <dossier>    compare les textes français de cette sortie avec ceux d'une autre sortie
//   node planches.mjs --bilan                 refait le contrôle et la planche d'un passage déjà fait (sans rouvrir l'app)
//
// Ce que l'outil relève à chaque écran, en plus de la photo :
//   - tous les textes visibles (y compris ceux que seul VoiceOver lit, et ceux posés par le CSS) ;
//   - les textes demandés à la traduction et absents du dictionnaire (TeeL.manques) ;
//   - les erreurs JavaScript ;
//   - ce qui déborde : texte coupé par son cadre, texte qui dépasse de sa case ou sort de l'écran, texte qui prend une ligne de plus qu'en français ;
//   - les textes restés identiques dans les deux langues (liste à relire : noms propres et unités, ou oubli) ;
//   - les traductions qu'aucun écran n'a montrées (jamais-vus-<code>.txt) : ce qu'il reste à relire à la main.
// Il écrit rapport.json, et planche.html : chaque écran en français et dans l'autre langue, côte à côte.
//
// Rien ne sort de l'ordinateur : l'app est servie en local, le serveur des comptes est un décor (planches-serveur.mjs),
// l'heure est fixe (les écrans sont les mêmes d'un passage à l'autre) et le GPS est simulé.
// Playwright (avec son Chromium) doit être installé sur la machine ; il n'est pas dans package.json exprès : il pèse 300 Mo.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { RACINE, chargerLangue } from './commun.mjs';
import { fauxServeur, CLIENT, CODE, JOUEURS } from './planches-serveur.mjs';
import { ECRANS } from './planches-ecrans.mjs';

const opt = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DEPOT = path.resolve(opt('--app') || RACINE), CHEMIN = '/beta/';
const SORTIE = path.resolve(opt('--sortie') || 'planches-sortie');
const BILAN = process.argv.includes('--bilan');
const LANGUES = BILAN ? JSON.parse(fs.readFileSync(path.join(SORTIE, 'rapport.json'), 'utf8')).langues : (opt('--langues') || 'fr,en').split(',');
const CHOIX = opt('--ecrans') ? opt('--ecrans').split(',') : null;
const ECHELLE = +(opt('--echelle') || 2);
// D'ordinaire le téléphone est français, et une autre langue est celle que le joueur a choisie dans les Réglages (gardée dans le téléphone).
// Avec --telephone, le passage de la langue de ce téléphone se fait sans aucun choix : c'est l'app qui suit le téléphone.
// Un téléphone dans une langue que l'app n'a pas (de-DE…) reçoit l'anglais : c'est le passage anglais qui se fait sur ce téléphone.
const TELEPHONE = opt('--telephone');
const TRADUITES = fs.existsSync(path.join(DEPOT, 'beta', 'langues')) ? fs.readdirSync(path.join(DEPOT, 'beta', 'langues')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)) : [];
const telephone = (lg, t = TELEPHONE) => { if (!t) return null; const l = t.toLowerCase().split('-')[0]; return (l === 'fr' || TRADUITES.includes(l) ? l : 'en') === lg ? t : null; };
// 20 décembre 2026, 15 h 30 à Paris : la nuit tombe pendant une partie de 18 trous, le bloc « Nuit » de la carte de score s'affiche
const MAINTENANT = Date.UTC(2026, 11, 20, 14, 30, 0);

/* ---------- comparer deux sorties (la même langue sur deux copies de l'app) ---------- */
if (opt('--comparer')) {
  const lire = d => JSON.parse(fs.readFileSync(path.join(d, 'rapport.json'), 'utf8'));
  const A = lire(path.resolve(opt('--comparer'))), B = lire(SORTIE), lg = LANGUES[0]; let ecarts = 0;
  const txt = e => (e?.[lg]?.textes || []).filter(x => !x.couvert).map(x => `${x.g}${x.a ? ' ' + x.a : ''} · ${x.t}`);
  for (const id of new Set([...Object.keys(A.ecrans), ...Object.keys(B.ecrans)])) {
    const a = txt(A.ecrans[id]), b = txt(B.ecrans[id]);
    if (!A.ecrans[id]?.[lg] || !B.ecrans[id]?.[lg]) { console.log(`${id} : absent d'un des deux passages`); ecarts++; continue; }
    const ca = new Map(), cb = new Map(); a.forEach(t => ca.set(t, (ca.get(t) || 0) + 1)); b.forEach(t => cb.set(t, (cb.get(t) || 0) + 1));
    const moins = [...ca].filter(([t, n]) => (cb.get(t) || 0) < n).map(([t]) => t), plus = [...cb].filter(([t, n]) => (ca.get(t) || 0) < n).map(([t]) => t);
    if (moins.length || plus.length) { ecarts++; console.log(`${id}\n${moins.map(t => '   avant : ' + t).join('\n')}\n${plus.map(t => '   après : ' + t).join('\n')}`); }
  }
  console.log(ecarts ? `${ecarts} écran(s) différent(s).` : `Les ${Object.keys(B.ecrans).length} écrans ont exactement les mêmes textes (${lg}).`);
  process.exit(ecarts ? 1 : 0);
}


/* ---------- l'app, servie en local ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream' };
const serveur = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DEPOT, p);
  if (!f.startsWith(DEPOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('absent'); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
const ADRESSE = `http://127.0.0.1:${serveur.address().port}`;

/* ---------- les parcours de golf (pour placer le joueur au GPS et inventer des parties) ---------- */
const INDEX = fs.readFileSync(path.join(DEPOT, 'beta', 'index.html'), 'utf8');
const FICHIER = Object.fromEntries([...INDEX.matchAll(/^ (\w+):\{ll:\[[^\n]*?file:'([^']+)'/gm)].map(m => [m[1], m[2]]));
const GOLFS = {}; for (const id of ['phare', 'ilbarritz', 'chiberta', 'imperatrice']) if (FICHIER[id]) GOLFS[id] = JSON.parse(fs.readFileSync(path.join(DEPOT, FICHIER[id]), 'utf8'));
const latLon = (id, [x, z]) => ({ latitude: GOLFS[id].proj.lat0 - z / GOLFS[id].proj.my, longitude: GOLFS[id].proj.lon0 + x / GOLFS[id].proj.mx });
// point à « s » mètres du départ sur la ligne de jeu du trou (s négatif : compté depuis le drapeau), « o » mètres sur le côté
function surTrou(id, n, s, o = 0) {
  const p = GOLFS[id].holes.find(h => h.n === n).p, L = p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  if (s < 0) s = L + s;
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (s <= d || i === p.length - 1) { const t = Math.max(0, Math.min(1, s / d)), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; return [a[0] + ux * d * t - uz * o, a[1] + uz * d * t + ux * o]; }
    s -= d; }
  return p.at(-1);
}

/* ---------- ce qu'on relève dans la page à chaque écran ---------- */
function releve() {
  const W = innerWidth, HT = innerHeight, out = [], LETTRE = /[A-Za-zÀ-ÖØ-öø-ÿŒœ]/;
  const chemin = el => { const p = []; for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.id) { p.unshift('#' + e.id); break; } p.unshift(e.tagName.toLowerCase() + (e.parentElement ? [...e.parentElement.children].indexOf(e) : 0)); } return p.join('>'); };
  const vu = el => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  // caché derrière une autre fenêtre (l'accueil sous les Réglages, par exemple) : on le note, sans le compter dans les débordements
  // (un bouton transparent posé par-dessus, comme le grand panneau « Marquer la balle », ne cache rien)
  const couvert = (el, x, y) => { if (x < 0 || y < 0 || x >= W || y >= HT) return false;
    for (let a = document.elementFromPoint(x, y); a && a !== document.documentElement; a = a.parentElement) { if (a === el || a.contains(el)) return false; const s = getComputedStyle(a);
      if (!/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(s.backgroundColor) || s.backgroundImage !== 'none' || /^(IMG|CANVAS|VIDEO)$/.test(a.tagName)) return true; } return false; };
  const coupe = (el, b) => { for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a), r = a.getBoundingClientRect();
      if ((s.overflowX === 'hidden' || s.overflowX === 'clip') && (b.right > r.right + 1.5 || b.left < r.left - 1.5)) return 'largeur';
      if ((s.overflowY === 'hidden' || s.overflowY === 'clip') && (b.bottom > r.bottom + 2 || b.top < r.top - 2)) return 'hauteur';
      if (s.position === 'fixed') break; } return ''; };
  // le texte dépasse de sa case sans être coupé (un bouton trop étroit, deux onglets qui se touchent) : case = premier parent qui n'est pas « en ligne »
  const depasse = (el, b) => { let a = el; while (a && a !== document.body && getComputedStyle(a).display === 'inline') a = a.parentElement;
    if (!a || a === document.body) return false; const r = a.getBoundingClientRect(); return b.right > r.right + 1.5 || b.left < r.left - 1.5; };
  const range = document.createRange(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t) continue;
    const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(el.tagName) || !vu(el)) continue;
    range.selectNodeContents(n); const rs = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0); if (!rs.length) continue;
    const b = range.getBoundingClientRect(), ecran = b.bottom > 0 && b.top < HT && b.right > 0 && b.left < W;
    const o = { g: 'texte', t, c: chemin(el), x: Math.round(b.left), y: Math.round(b.top), l: Math.round(b.width), h: Math.round(b.height), lignes: new Set(rs.map(r => Math.round(r.top / 4))).size };
    if (!ecran) o.loin = 1; else if (couvert(el, b.left + b.width / 2, b.top + Math.min(b.height / 2, 8))) o.couvert = 1;
    if (ecran && !o.couvert && LETTRE.test(t)) { const c = coupe(el, b); if (c) o.coupe = c; if (b.right > W + 1.5 || b.left < -1.5) o.hors = 1; if (depasse(el, b)) o.sort = 1; }
    out.push(o);
  }
  for (const el of document.body.querySelectorAll('*')) {
    if (/^(SCRIPT|STYLE)$/.test(el.tagName) || !vu(el)) continue;
    for (const a of ['aria-label', 'title', 'placeholder', 'alt']) { const v = (el.getAttribute(a) || '').replace(/\s+/g, ' ').trim(); if (v) out.push({ g: 'attribut', a, t: v, c: chemin(el) }); }
    for (const ps of ['::before', '::after']) { const c = getComputedStyle(el, ps).content; if (c && c[0] === '"' && LETTRE.test(c)) out.push({ g: 'css', t: c.slice(1, -1), c: chemin(el) + ps }); }
  }
  return { textes: out, langue: window.TeeL ? TeeL.langue : 'fr', manques: window.TeeL ? [...TeeL.manques] : [], titre: document.title };
}

/* ---------- le passage ---------- */
fs.mkdirSync(SORTIE, { recursive: true });
const RAPPORT = BILAN ? JSON.parse(fs.readFileSync(path.join(SORTIE, 'rapport.json'), 'utf8')) : { app: DEPOT, date: new Date(MAINTENANT).toISOString(), langues: LANGUES, ...(TELEPHONE ? { telephone: TELEPHONE } : {}), ordre: [], ecrans: {}, pannes: [] };
if (BILAN) serveur.close();
else {
const { chromium } = createRequire(import.meta.url)('playwright');
const BRUIT = /supabase|ERR_INTERNET_DISCONNECTED|ERR_FAILED|Failed to fetch|GPU stall|GL Driver|WebGL|Unrecognized feature|net::ERR_ABORTED|Automatic fallback to software/i;
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const faire = ECRANS.filter(e => !CHOIX || CHOIX.includes(e.id));
if (CHOIX) for (const c of CHOIX) if (!ECRANS.some(e => e.id === c)) { console.error(`Parcours d'écrans inconnu : ${c}. Connus : ${ECRANS.map(e => e.id).join(', ')}`); process.exit(2); }

for (const lg of LANGUES) {
  fs.mkdirSync(path.join(SORTIE, lg), { recursive: true });
  for (const E of faire) {
    const t0 = Date.now();
    const faux = fauxServeur({ maintenant: MAINTENANT, golfs: GOLFS });
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: ECHELLE, isMobile: true, hasTouch: true, userAgent: UA, locale: telephone(lg) || 'fr-FR', timezoneId: 'Europe/Paris',
      serviceWorkers: 'block', reducedMotion: 'reduce', ...(E.gps === false ? {} : { permissions: ['geolocation'], geolocation: { latitude: 48.8566, longitude: 2.3522, accuracy: 30 } }) });
    await ctx.route(/supabase\.co|open-meteo\.com|api\.met\.no/, r => r.abort('internetdisconnected'));
    await ctx.clock.setFixedTime(MAINTENANT);
    await ctx.exposeFunction('__teeFaux', st => faux.traiter(st));
    await ctx.addInitScript(CLIENT);
    // la langue : comme si le joueur l'avait choisie dans les Réglages, gardée dans le téléphone. En français, et avec
    // --telephone, rien n'est gardé : l'app suit le téléphone (le contrôle « la page est en … » dit si elle a pris la bonne langue).
    if (!telephone(lg)) await ctx.addInitScript(l => { try { l === 'fr' ? localStorage.removeItem('tee.langue') : localStorage.setItem('tee.langue', l); } catch (e) {} }, lg);
    // la bienvenue du premier lancement est déjà passée, sauf pour les écrans qui la montrent (premiere)
    if (!E.premiere) await ctx.addInitScript(() => { try { if (!localStorage.getItem('tee.bienvenue')) localStorage.setItem('tee.bienvenue', '2'); sessionStorage.setItem('tee.lance', '1'); sessionStorage.setItem('tee.suite', '1'); } catch (e) {} });
    if (E.compte) await ctx.addInitScript(u => { try { if (!localStorage.getItem('tee.test.vu')) { localStorage.setItem('tee.test.vu', '1'); localStorage.setItem('tee.test.session', JSON.stringify({ user: u })); } } catch (e) {} }, faux.utilisateur(E.compte));
    if (E.memoire) await ctx.addInitScript(m => { try { if (!localStorage.getItem('tee.test.mem')) { localStorage.setItem('tee.test.mem', '1'); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); } } catch (e) {} }, E.memoire);
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !BRUIT.test(m.text())) erreurs.push('[console] ' + m.text()); });
    let heure = MAINTENANT;
    const S = {
      page, ctx, faux, langue: lg, CODE, JOUEURS, GOLFS,
      $: s => page.locator(s),
      attendre: ms => page.waitForTimeout(ms),
      // l'heure avance à la main (l'heure de la page est fixe, pour des écrans identiques d'un passage à l'autre)
      async avancer(ms) { heure += ms; faux.maintenant = heure; await ctx.clock.setFixedTime(heure); },
      async accueil() { await page.goto(ADRESSE + CHEMIN); await page.locator('#pickList .hL').first().waitFor({ state: 'visible', timeout: 30000 }); await page.waitForTimeout(500); },
      async parcours(id, plus = '') { await page.goto(`${ADRESSE}${CHEMIN}?golf=${id}${plus}`); await page.waitForFunction(() => document.body.classList.contains('menu'), null, { timeout: 90000 }); await page.locator('#start:visible, #resume:visible').first().waitFor({ state: 'visible' });
        await page.waitForFunction(() => !document.getElementById('load'), null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(900); },
      async partie({ trous = null, premier = 1 } = {}) { if (trous) await page.locator(`#mTab [data-nb="${trous}"]`).click(); if (premier !== 1) await page.locator(`#mTab [data-st="${premier}"]`).click();
        await page.locator('#start').click(); await page.waitForFunction(() => document.body.classList.contains('game'), null, { timeout: 30000 }); await page.locator('#ball').waitFor({ state: 'visible' }); await page.waitForTimeout(700); },
      // GPS : le joueur à « s » mètres du départ du trou n (négatif : depuis le drapeau), « o » mètres sur le côté
      async gps(id, n, s, o = 0, precision = 4) { await ctx.setGeolocation({ ...latLon(id, surTrou(id, n, s, o)), accuracy: precision }); await page.waitForTimeout(350); },
      async gpsLibre(latitude, longitude, precision = 4) { await ctx.setGeolocation({ latitude, longitude, accuracy: precision }); await page.waitForTimeout(350); },
      // marquer la balle (comme l'appui long) ; l'app ignore deux marques dans la même seconde
      async marquer() { await page.waitForTimeout(1100); await page.evaluate(() => document.getElementById('ball').click()); await page.waitForTimeout(250); },
      async finirTrou() { await page.evaluate(() => document.getElementById('holed').click()); await page.waitForTimeout(300); },
      // les messages du haut de l'écran s'effacent seuls : on attend qu'il n'y en ait plus avant l'écran suivant
      async sansMessage() { await page.waitForFunction(() => document.getElementById('toast').hidden, null, { timeout: 12000 }).catch(() => {}); await page.waitForTimeout(150); },
      async menu(action) { await page.locator('#bOpt').click(); await page.waitForTimeout(150); await page.locator(`#gMenu [data-m="${action}"]`).click(); await page.waitForTimeout(300); },
      // depuis l'accueil : ouvrir les Réglages ou le Profil (les deux ronds en haut à droite), et attendre que le compte soit relu
      reglages: () => S.rond('.acctBtn'), profil: () => S.rond('.profB'),
      async rond(bouton) { await page.locator('#pick ' + bouton).first().click(); await page.locator('#acc').waitFor({ state: 'visible' });
        await page.waitForFunction(() => !document.getElementById('accBody').classList.contains('busy') && !document.getElementById('acc').classList.contains('glis'), null, { timeout: 15000 }); await page.waitForTimeout(300); },
      // la partie de « racine » qui défile (elle-même ou ce qu'elle contient) : 'haut', 'bas', 'suite' (un écran plus bas) ou 'reste' (ne bouge pas).
      // Répond ce qu'il reste à faire défiler, en pixels.
      defiler(racine, ou) { return page.evaluate(([sel, ou]) => { const r = document.querySelector(sel); if (!r) return 0;
        const e = [r, ...r.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 24 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility())
          .sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight))[0]; if (!e) return 0;
        const max = e.scrollHeight - e.clientHeight, pas = Math.max(200, e.clientHeight - 110);
        // « suite » : un écran plus bas ; s'il ne restait ensuite qu'un liseré (moins de 40 px), on va tout de suite au bout, sans photo de plus
        if (ou !== 'reste') e.scrollTop = ou === 'haut' ? 0 : ou === 'bas' || max - (e.scrollTop + pas) < 40 ? max : e.scrollTop + pas;
        return Math.max(0, Math.round(max - e.scrollTop)); }, [racine, ou]); },
      // un écran plus haut que le téléphone : une photo par hauteur d'écran (id, id-2, id-3…)
      async photos(id, titre, racine, o = {}) { await S.defiler(racine, 'haut'); await S.photo(id, titre, o);
        let reste = await S.defiler(racine, 'reste');
        for (let k = 2; reste > 0 && k <= 8; k++) { reste = await S.defiler(racine, 'suite'); await S.photo(`${id}-${k}`, `${titre} (suite)`, o); } },
      async photo(id, titre, o = {}) {
        await page.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))));
        await page.waitForTimeout(o.pause ?? 350);
        const r = await page.evaluate(releve);
        await page.screenshot({ path: path.join(SORTIE, lg, id + '.jpg'), type: 'jpeg', quality: 78, animations: 'disabled', caret: 'hide' });
        if (!RAPPORT.ecrans[id]) { RAPPORT.ecrans[id] = { titre, groupe: E.titre }; RAPPORT.ordre.push(id); }
        RAPPORT.ecrans[id][lg] = { ...r, erreurs: erreurs.splice(0) };
        if (r.langue !== lg) RAPPORT.pannes.push(`${lg} · ${id} : la page est en « ${r.langue} »`);
      },
    };
    try { await E.jouer(S); }
    catch (e) { RAPPORT.pannes.push(`${lg} · ${E.id} : ${String(e.message || e).split('\n')[0]}`); await page.screenshot({ path: path.join(SORTIE, lg, `_panne-${E.id}.jpg`), type: 'jpeg', quality: 60 }).catch(() => {}); }
    if (erreurs.length) RAPPORT.pannes.push(`${lg} · ${E.id} : erreurs JavaScript hors écran : ${erreurs.join(' | ')}`);
    await ctx.close();
    console.log(`${lg} · ${E.id} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
}
await nav.close(); serveur.close();
}

/* ---------- le contrôle : ce qui manque, ce qui casse, ce qui déborde, ce qui n'a pas changé ---------- */
const autres = LANGUES.filter(l => l !== 'fr');
// Textes qui ont le droit d'être les mêmes dans toutes les langues : la liste relue à la main (planches-pareils.txt),
// les noms des golfs et des villes, et tout ce que les joueurs inventés ont écrit (pseudos, messages : on ne traduit pas un joueur).
// Un texte de l'écran est comparé morceau par morceau, sans ses chiffres ni sa ponctuation : la liste est rangée de la même façon.
const morceaux = t => t.split(/\s[·:–—]\s|[,:]\s|\s?[«»“”()]\s?/).map(m => m.replace(/[\d±+−.,%/]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(m => /[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2}/.test(m));
const PAREILS = new Set(), pareil = v => { PAREILS.add(v.trim().toLowerCase()); for (const m of morceaux(v)) PAREILS.add(m.toLowerCase()); };
try { for (const l of fs.readFileSync(new URL('./planches-pareils.txt', import.meta.url), 'utf8').split('\n')) if (l.trim() && !l.startsWith('#')) pareil(l); } catch (e) {}
for (const src of [INDEX, fs.readFileSync(path.join(DEPOT, 'beta', 'parcours.js'), 'utf8')])
  for (const m of src.matchAll(/\b(?:short|name|full|zone|sub|nom):(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) for (const x of (m[1] ?? m[2]).replace(/\\(.)/g, '$1').split(' · ')) pareil(x);
{ const f = fauxServeur({ maintenant: MAINTENANT, golfs: GOLFS }); for (const t of Object.values(f.T)) for (const r of t) for (const v of Object.values(r)) if (typeof v === 'string' && /[A-Za-zÀ-ÿ]{2}/.test(v) && !/^\d{4}-\d\d-\d\dT/.test(v)) pareil(v); }
// ce que le dictionnaire de la langue sait écrire : un texte de l'écran fait de ces morceaux est bien dans la langue, même s'il s'écrit comme en français (« Birdie », « Distance »)
function ecrits(lg) { if (!ecrits[lg]) { const s = new Set(); try { const D = chargerLangue(path.join(DEPOT, 'beta'), lg).__dico?.textes || {};
      for (const v of Object.values(D)) for (const w of [].concat(v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : v)) if (typeof w === 'string') for (const m of w.replace(/<[^>]+>/g, ' ').split(/\{\d+\^?\}|\{n\}|\s[·:]\s|[,:.?!]\s|[.?!]$/)) if (m.trim()) s.add(m.trim().toLowerCase()); } catch (e) {} ecrits[lg] = s; } return ecrits[lg]; }
const bilan = { manques: new Map(), erreurs: [], debords: [], pareils: new Map() };
for (const id of RAPPORT.ordre) {
  const e = RAPPORT.ecrans[id], fr = e.fr;
  for (const lg of LANGUES) { const r = e[lg]; if (!r) continue;
    for (const m of r.manques) bilan.manques.set(m, [...(bilan.manques.get(m) || []), `${lg} ${id}`]);
    for (const x of r.erreurs) bilan.erreurs.push(`${lg} · ${id} : ${x}`); }
  for (const lg of autres) { const r = e[lg]; if (!r || !fr) continue;
    // le même endroit de la page dans les deux langues : ce qui est coupé, sort de l'écran ou prend une ligne de plus alors que le français tenait
    const parChemin = new Map(); for (const x of fr.textes) if (x.g === 'texte') parChemin.set(x.c, [...(parChemin.get(x.c) || []), x]);
    const rang = new Map();
    for (const x of r.textes) { if (x.g !== 'texte') continue; const k = rang.get(x.c) || 0; rang.set(x.c, k + 1); const f = (parChemin.get(x.c) || [])[k] || {};
      if (x.couvert || x.loin) continue;
      if (x.coupe && x.coupe !== f.coupe) bilan.debords.push(`${id} : « ${x.t} » est coupé en ${x.coupe} (en français : « ${f.t ?? '?'} ») · ${x.c}`);
      else if (x.hors && !f.hors) bilan.debords.push(`${id} : « ${x.t} » sort de l'écran (en français : « ${f.t ?? '?'} ») · ${x.c}`);
      else if (x.sort && !f.sort) bilan.debords.push(`${id} : « ${x.t} » dépasse de sa case (en français : « ${f.t ?? '?'} ») · ${x.c}`);
      else if (f.lignes && x.lignes > f.lignes) bilan.debords.push(`${id} : « ${x.t} » tient sur ${x.lignes} lignes, ${f.lignes} en français (« ${f.t} ») · ${x.c}`); }
    // textes restés les mêmes : noms propres, unités… ou oubli
    const vusFr = new Set(fr.textes.map(x => x.t)), E = ecrits(lg);
    for (const x of r.textes) { if (!vusFr.has(x.t)) continue;
      const reste = morceaux(x.t).filter(m => !PAREILS.has(m.toLowerCase()) && !E.has(m.toLowerCase()));
      if (reste.length) bilan.pareils.set(x.t, [...(bilan.pareils.get(x.t) || []), id]); }
  }
}
// les traductions qu'aucun écran n'a montrées. Une traduction est « vue » si un texte ou une étiquette d'un écran la contient
// (ses valeurs {0} remplacées par n'importe quoi ; un texte coupé par des balises est cherché morceau par morceau).
function jamaisVus(lg) {
  const D = chargerLangue(path.join(DEPOT, 'beta'), lg).__dico?.textes || {}, vus = new Set();
  for (const id of RAPPORT.ordre) for (const x of RAPPORT.ecrans[id][lg]?.textes || []) vus.add(x.t);
  const ecran = [...vus], ech = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const vu = w => w.replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(x => /[\p{L}]{2}/u.test(x)).every(seg => {
    const p = seg.split(/\{\d+\^?\}|\{n\}/), bord = x => /^\p{L}/u.test(x) ? '(?<![\\p{L}])' : '', fin = x => /\p{L}$/u.test(x) ? '(?![\\p{L}])' : '';   // mot entier, sauf du côté d'une valeur
    const re = new RegExp(bord(p[0].trim()) + p.map(x => ech(x.trim())).filter(Boolean).join('[\\s\\S]*?') + fin(p[p.length - 1].trim()), 'iu');
    return ecran.some(t => re.test(t)); });
  return Object.entries(D).filter(([, v]) => { const f = [].concat(v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : v).filter(w => typeof w === 'string'); return f.length && !f.some(vu); }).map(([k, v]) => [k, v]);
}
const jamais = Object.fromEntries(autres.map(lg => [lg, jamaisVus(lg)]));
for (const lg of autres) fs.writeFileSync(path.join(SORTIE, `jamais-vus-${lg}.txt`), jamais[lg].map(([k, v]) => `${k}\n    → ${[].concat(typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : v).join(' | ')}`).join('\n') + '\n');
RAPPORT.bilan = { manques: Object.fromEntries(bilan.manques), erreurs: bilan.erreurs, debords: bilan.debords, pareils: Object.fromEntries([...bilan.pareils].map(([t, l]) => [t, [...new Set(l)]])),
  jamais: Object.fromEntries(autres.map(lg => [lg, jamais[lg].map(([k]) => k)])) };
fs.writeFileSync(path.join(SORTIE, 'rapport.json'), JSON.stringify(RAPPORT));

/* ---------- la planche : chaque écran, français à gauche, l'autre langue à droite ---------- */
// Une page seule (planche.html) à côté des dossiers de photos : elle s'ouvre telle quelle, ou se publie avec ses photos.
// « <!-- note --> » marque l'endroit où glisser un mot d'accompagnement avant de l'envoyer à quelqu'un.
const NOMS = { fr: 'Français', en: 'English' }, EN_FRANCAIS = { fr: 'français', en: 'anglais' };
const enLangues = LANGUES.map(l => 'en ' + (EN_FRANCAIS[l] || NOMS[l] || l)).join(' et ');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ancre = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const groupes = []; for (const id of RAPPORT.ordre) { const g = RAPPORT.ecrans[id].groupe; (groupes.find(x => x.nom === g) || groupes[groupes.push({ nom: g, ids: [] }) - 1]).ids.push(id); }
const nEcrans = n => `${n} écran${n > 1 ? 's' : ''}`, cote = 393, haut = 852;
const legende = l => (NOMS[l] || l) + (telephone(l, RAPPORT.telephone) ? ` · téléphone ${RAPPORT.telephone}, sans choix dans les Réglages` : '');
const figure = (id, e, l) => `<figure><img src="${l}/${id}.jpg" alt="${esc(e.titre)} (${NOMS[l] || l})" loading="lazy" decoding="async" width="${cote}" height="${haut}"><figcaption>${esc(legende(l))}</figcaption></figure>`;
const sommaire = groupes.map((g, i) => `<a href="#${ancre(g.nom)}"><b>${i + 1}</b><span>${esc(g.nom)}</span><em>${g.ids.length}</em></a>`).join('');
const corps = groupes.map((g, i) => `<section id="${ancre(g.nom)}"><div class="tete"><b>${i + 1}</b><h2>${esc(g.nom)}</h2><em>${nEcrans(g.ids.length)}</em></div>${g.ids.map(id => { const e = RAPPORT.ecrans[id];
  return `<article><h3>${esc(e.titre)}</h3><div class="paire">${LANGUES.filter(l => e[l]).map(l => figure(id, e, l)).join('')}</div></article>`; }).join('')}</section>`).join('\n');
const titrePage = `Tee Line : tous les écrans, ${enLangues}`;
fs.writeFileSync(path.join(SORTIE, 'planche.html'), `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titrePage)}</title>
<meta name="claude:search" content="Planches de contrôle de l'application de golf Tee Line : chaque écran de l'app photographié dans chaque langue, côte à côte, sur un écran de téléphone. Les écrans sont rangés par moment d'usage : accueil, avant la partie, pendant la partie, compte, statistiques, contributeurs. Sert à relire une traduction et sa mise en page avant de la mettre en ligne.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Condensed:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root{
  /* le papier et l'encre de Tee Line, une seule ambiance comme l'app. Une colonne : sommaire, puis un chapitre par moment d'usage, une paire de téléphones par écran */
  --papier:#f3eee2; --carte:#ece4d2; --encre:#2b2a26; --gris:#6b665a; --filet:#cfc6b1; --orange:#e4572e;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace; --texte:"IBM Plex Sans Condensed","Helvetica Neue",Arial,sans-serif;
  color-scheme:light;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
html,body{margin:0}
body{background:var(--papier);color:var(--encre);font:400 17px/1.5 var(--texte);padding:32px 20px 72px}
main{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:56px}
header{display:flex;flex-direction:column;gap:10px}
.sur{font:500 11px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--gris)}
h1{font:500 30px/1.15 var(--mono);margin:0;text-wrap:balance}
header p{margin:0;max-width:62ch;color:var(--gris)}
.note{border-left:3px solid var(--orange);padding:2px 0 2px 14px;max-width:62ch}
.note p{margin:0 0 8px}.note p:last-child{margin:0}
.note b{font-weight:600}
nav{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));border-top:1px solid var(--encre);border-left:1px solid var(--filet)}
nav a{display:flex;align-items:baseline;gap:10px;padding:11px 12px;border-right:1px solid var(--filet);border-bottom:1px solid var(--filet);color:inherit;text-decoration:none}
nav a:hover,nav a:focus-visible{background:var(--carte)}
nav b{font:500 11px/1 var(--mono);color:var(--gris);min-width:1.6em}
nav span{flex:1;font-weight:500}
nav em{font:500 11px/1 var(--mono);font-style:normal;color:var(--gris)}
section{display:flex;flex-direction:column;gap:28px;scroll-margin-top:16px}
.tete{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;border-top:1px solid var(--encre);border-bottom:1px solid var(--encre);padding:10px 0}
.tete b{font:500 13px/1 var(--mono);letter-spacing:.16em;color:var(--gris)}
.tete h2{font:600 22px/1.2 var(--texte);margin:0}
.tete em{font:500 11px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;font-style:normal;color:var(--gris);margin-left:auto}
article{display:flex;flex-direction:column;gap:10px}
h3{font:500 17px/1.3 var(--texte);margin:0}
.paire{display:grid;grid-template-columns:repeat(${LANGUES.length},minmax(0,1fr));gap:16px}
figure{margin:0;display:flex;flex-direction:column;gap:6px}
img{display:block;width:100%;height:auto;border:1px solid var(--encre);background:var(--carte)}
figcaption{font:500 11px/1.3 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--gris)}
footer{font:500 11px/1.6 var(--mono);letter-spacing:.08em;color:var(--gris);border-top:1px solid var(--filet);padding-top:14px}
@media (max-width:420px){body{padding:24px 16px 56px}h1{font-size:24px}.paire{gap:10px}main{gap:44px}}
</style>
</head>
<body>
<main>
<header>
  <span class="sur">Tee Line · ${LANGUES.map(l => esc(NOMS[l] || l)).join(' / ')} · ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })}</span>
  <h1>Tous les écrans, ${esc(enLangues)}</h1>
  <p>${nEcrans(RAPPORT.ordre.length)}, ${LANGUES.length > 1 ? `les mêmes dans chaque langue : ${LANGUES.map((l, i) => `${i ? (i === LANGUES.length - 1 ? 'à droite ' : 'puis ') : 'à gauche '}${l === 'fr' ? 'le français' : l === 'en' ? 'l’anglais' : esc(NOMS[l] || l)}`).join(', ')}` : 'dans l’ordre où un joueur les rencontre'}. Joueurs, parties et relevés sont inventés pour la photo.</p>
</header>
<!-- note -->
<nav aria-label="Sommaire">${sommaire}</nav>
${corps}
<footer>Photos faites par outils/langues/planches.mjs sur un écran de ${393} × ${852} points. Heure de l’app fixée au ${new Date(MAINTENANT).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })}, GPS simulé.</footer>
</main>
</body>
</html>
`);

/* ---------- le résumé ---------- */
const B = RAPPORT.bilan, titre = (n, t) => console.log(`\n== ${t} : ${n}`);
console.log(`\n${RAPPORT.ordre.length} écrans photographiés en ${LANGUES.join(', ')} → ${SORTIE}`);
if (RAPPORT.pannes.length) { titre(RAPPORT.pannes.length, 'Pannes du parcours des écrans'); RAPPORT.pannes.forEach(p => console.log('  ' + p)); }
if (B.erreurs.length) { titre(B.erreurs.length, 'Erreurs JavaScript'); B.erreurs.forEach(p => console.log('  ' + p)); }
if (Object.keys(B.manques).length) { titre(Object.keys(B.manques).length, 'Textes demandés et absents du dictionnaire'); for (const [m, l] of Object.entries(B.manques)) console.log(`  « ${m} » (${l[0]})`); }
if (B.debords.length) { titre(B.debords.length, 'Débordements'); B.debords.forEach(p => console.log('  ' + p)); }
if (Object.keys(B.pareils).length) { titre(Object.keys(B.pareils).length, 'Textes identiques dans les deux langues, à relire (les ranger dans planches-pareils.txt une fois vus)'); for (const [t, l] of Object.entries(B.pareils)) console.log(`  ${t}   [${l.slice(0, 3).join(', ')}${l.length > 3 ? '…' : ''}]`); }
for (const lg of autres) console.log(`\n== Traductions qu'aucun écran n'a montrées (${lg}) : ${B.jamais[lg].length} sur ${Object.keys(chargerLangue(path.join(DEPOT, 'beta'), lg).__dico?.textes || {}).length} → ${path.join(SORTIE, `jamais-vus-${lg}.txt`)}`);
process.exit(RAPPORT.pannes.length || B.erreurs.length || Object.keys(B.manques).length ? 1 : 0);

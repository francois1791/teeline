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
import { ECRANS } from './captures-ecrans.mjs';

const opt = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DEPOT = path.resolve(opt('--app') || RACINE), CHEMIN = process.env.CHEMIN || '/', NATIF = process.env.NATIF !== '0', [LARG, HAUTR] = (process.env.TAILLE || '393x852').split('x').map(Number);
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
const MAINTENANT = Date.UTC(2026, 8, 12, 7, 41, 0);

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
  const f = path.join(DEPOT, 'www', p === '/' ? 'index.html' : p);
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

const PONT = fs.readFileSync(new URL('./pont.js', import.meta.url), 'utf8').replace('/*TELEPHONE*/', () => '{const COPIE={n:0,v:{}};\n' + fs.readFileSync(path.join(DEPOT, 'ios/App/App/telephone.js'), 'utf8') + '}');

// zones occupées par le système, en points : x0,y0,x1,y1 séparés par des points-virgules
const ZONES = [];
const ZONES_JS = Z => { const W = innerWidth, H = innerHeight, S = [], T = [];
  document.querySelectorAll('.__zone').forEach(e => e.remove());
  const vu = el => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  for (const el of document.querySelectorAll('button,a[href],summary,[role=button],[role=switch],[role=slider],input,textarea,select')) { if (!vu(el)) continue;
    const b = el.getBoundingClientRect(); if (!b.width || !b.height || b.bottom <= 0 || b.top >= H || b.right <= 0 || b.left >= W) continue;
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2; if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
    const top = document.elementFromPoint(cx, cy); if (!top || !(top === el || el.contains(top) || top.contains(el))) continue;
    for (const z of Z) { const x = Math.max(0, Math.min(b.right, z[2]) - Math.max(b.left, z[0])), y = Math.max(0, Math.min(b.bottom, z[3]) - Math.max(b.top, z[1])); if (!x || !y) continue;
      S.push({ nom: (el.getAttribute('aria-label') || el.innerText || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 40), part: Math.round(100 * x * y / (b.width * b.height)), centre: cx >= z[0] && cx <= z[2] && cy >= z[1] && cy <= z[3], b: [b.left, b.top, b.right, b.bottom].map(Math.round) }); } }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), R = document.createRange();
  for (let n; (n = w.nextNode());) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t) continue; const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|TITLE)$/.test(el.tagName) || !vu(el)) continue; R.selectNodeContents(n);
    for (const b of R.getClientRects()) { const cx = Math.min(W - 1, Math.max(0, b.left + b.width / 2)), cy = b.top + b.height / 2; if (cy < 0 || cy >= H) continue; const top = document.elementFromPoint(cx, cy);
      if (el.closest('button,a') || (top && !(top === el || el.contains(top) || top.contains(el)))) continue;
      if (Z.some(z => Math.min(b.right, z[2]) - Math.max(b.left, z[0]) > 4 && Math.min(b.bottom, z[3]) - Math.max(b.top, z[1]) > 4)) { T.push(t.slice(0, 50)); break; } } }
  return { S, T, page: W + 'x' + H, marges: getComputedStyle(document.documentElement).getPropertyValue('--tS') }; };
const PEINDRE = Z => Z.forEach(z => { const d = document.createElement('div'); d.className = '__zone'; d.style.cssText = `position:fixed;left:${z[0]}px;top:${z[1]}px;width:${z[2] - z[0]}px;height:${z[3] - z[1]}px;background:rgba(40,90,255,.35);outline:1px solid #25f;z-index:2147483647;pointer-events:none`; document.body.appendChild(d); });

// la barre d'état de l'iPhone (heure, réseau, batterie), que le navigateur n'a pas : dessinée par-dessus la page
const BARRE = () => { if (document.getElementById('__barre')) return; const d = document.createElement('div'); d.id = '__barre'; d.style.cssText = 'position:fixed;left:0;right:0;top:0;height:62px;z-index:2147483647;pointer-events:none;color:#2b2a26';
  d.innerHTML = `<span style="position:absolute;left:0;width:148px;top:23px;text-align:center;font:600 17px/22px -apple-system,var(--sf);letter-spacing:-.2px">9:41</span><svg style="position:absolute;right:36px;top:27px" width="80" height="14" viewBox="0 0 80 14" fill="currentColor"><rect x="0" y="8.6" width="3.2" height="4.4" rx=".9"/><rect x="5.2" y="6" width="3.2" height="7" rx=".9"/><rect x="10.4" y="3.4" width="3.2" height="9.6" rx=".9"/><rect x="15.6" y=".8" width="3.2" height="12.2" rx=".9"/><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="butt"><path d="M25.6 5.2a10.6 10.6 0 0 1 14.8 0M28.4 8.1a6.6 6.6 0 0 1 9.2 0"/></g><path d="M33 13l2.9-2.9a4.1 4.1 0 0 0-5.8 0z"/><rect x="47.5" y=".9" width="25" height="12.2" rx="3.9" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="49.3" y="2.7" width="21.4" height="8.6" rx="2.4"/><path d="M74.1 5v4.2c.8-.3 1.4-1.1 1.4-2.1s-.6-1.8-1.4-2.1z" opacity=".45"/></svg><i style="position:fixed;left:50%;bottom:8px;width:144px;height:5px;margin-left:-72px;border-radius:3px;background:#2b2a26"></i>`; document.body.appendChild(d); };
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
    const ctx = await nav.newContext({ viewport: { width: LARG, height: HAUTR }, deviceScaleFactor: ECHELLE, isMobile: true, hasTouch: true, userAgent: UA, locale: telephone(lg) || 'fr-FR', timezoneId: 'Europe/Paris',
      serviceWorkers: 'block', reducedMotion: 'reduce', ...(E.gps === false ? {} : { permissions: ['geolocation'], geolocation: { latitude: 48.8566, longitude: 2.3522, accuracy: 30 } }) });
    await ctx.route(/supabase\.co|open-meteo\.com|api\.met\.no/, r => r.abort('internetdisconnected'));
    await ctx.clock.setFixedTime(MAINTENANT);
    await ctx.exposeFunction('__teeFaux', st => faux.traiter(st));
    await ctx.addInitScript(CLIENT);
    if (NATIF) { await ctx.addInitScript({ content: PONT });
      await ctx.route(/^https:\/\/teeline\.eu\//, r => { const f = path.join(DEPOT, decodeURIComponent(new URL(r.request().url()).pathname)); (RAPPORT.reseau = RAPPORT.reseau || []).push(r.request().url());
        return fs.existsSync(f) ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }, body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); }); }
    ctx.on('request', q => { const u = new URL(q.url()); if (u.host !== new URL(ADRESSE).host) (RAPPORT.hotes = RAPPORT.hotes || {})[u.host] = ((RAPPORT.hotes || {})[u.host] || 0) + 1; });
    // la langue : comme si le joueur l'avait choisie dans les Réglages, gardée dans le téléphone. En français, et avec
    // --telephone, rien n'est gardé : l'app suit le téléphone (le contrôle « la page est en … » dit si elle a pris la bonne langue).
    if (!telephone(lg)) await ctx.addInitScript(l => { try { l === 'fr' ? localStorage.removeItem('tee.langue') : localStorage.setItem('tee.langue', l); } catch (e) {} }, lg);
    // la bienvenue du premier lancement est déjà passée, sauf pour les écrans qui la montrent (premiere)
    if (!E.premiere) await ctx.addInitScript(() => { try { if (!localStorage.getItem('tee.bienvenue')) localStorage.setItem('tee.bienvenue', '2'); sessionStorage.setItem('tee.lance', '1'); sessionStorage.setItem('tee.suite', '1'); } catch (e) {} });
    if (E.compte) await ctx.addInitScript(u => { try { if (!localStorage.getItem('tee.test.vu')) { localStorage.setItem('tee.test.vu', '1'); localStorage.setItem('tee.test.session', JSON.stringify({ user: u })); } } catch (e) {} }, faux.utilisateur(E.compte));
    if (E.memoire) await ctx.addInitScript(m => { try { if (!localStorage.getItem('tee.test.mem')) { localStorage.setItem('tee.test.mem', '1'); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); } } catch (e) {} }, E.memoire);
    const page = await (async()=>{const pg=await ctx.newPage();pg.setDefaultTimeout(60000);const c=await ctx.newCDPSession(pg);const [top,right,bottom,left]=process.env.INSETS.split(',').map(Number);await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,right,bottom,left}});return pg;})(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !BRUIT.test(m.text())) erreurs.push('[console] ' + m.text()); });
    let heure = MAINTENANT;
    const S = {
      page, ctx, faux, langue: lg, CODE, JOUEURS, GOLFS,
      $: s => page.locator(s),
      attendre: ms => page.waitForTimeout(ms),
      // l'heure avance à la main (l'heure de la page est fixe, pour des écrans identiques d'un passage à l'autre)
      async avancer(ms) { heure += ms; faux.maintenant = heure; await ctx.clock.setFixedTime(heure); },
      async accueil() { await page.goto(ADRESSE + CHEMIN); await page.locator('#pickList .hL').first().waitFor({ state: 'visible', timeout: 150000 }); await page.waitForTimeout(500); },
      async parcours(id, plus = '') { await page.goto(`${ADRESSE}${CHEMIN}?golf=${id}${plus}`); await page.waitForFunction(() => document.body.classList.contains('menu'), null, { timeout: 200000 }); await page.locator('#start:visible, #resume:visible').first().waitFor({ state: 'visible' });
        await page.waitForFunction(() => !document.getElementById('load'), null, { timeout: 150000 }).catch(() => {}); await page.waitForTimeout(900); },
      async partie({ trous = null, premier = 1 } = {}) { if (trous) await page.locator(`#mTab [data-nb="${trous}"]`).click(); if (premier !== 1) await page.locator(`#mTab [data-st="${premier}"]`).click();
        await page.locator('#start').click(); await page.waitForFunction(() => document.body.classList.contains('game'), null, { timeout: 150000 }); await page.locator('#ball').waitFor({ state: 'visible' }); await page.waitForTimeout(700); },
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
        await page.evaluate(BARRE); await page.screenshot({ path: path.join(SORTIE, lg, id + '.png'), animations: 'disabled', caret: 'hide' });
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

console.log('pannes :', RAPPORT.pannes.join('\n') || 'aucune');

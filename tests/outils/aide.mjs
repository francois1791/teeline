// Outils communs aux tests dans le navigateur.
// - Le serveur Supabase réel est TOUJOURS coupé (aucune requête ne sort vers *.supabase.co).
// - Les erreurs JavaScript de la page sont relevées et font échouer le test.
// - Le GPS est simulé : on donne au navigateur une latitude / longitude, comme le ferait l'iPhone.
import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import geo from 'geographiclib-geodesic';
import { catalogue, ville, sansAccent } from './catalogue.mjs';

export { expect };
// BANC : la copie du dépôt où sont ces tests. Les captures et les mesures s'y écrivent (docs/tests/).
// DEPOT : le dossier de l'app à tester. Par défaut le même. Pour tester une autre copie de l'app
// (une branche de correction, par exemple) sans y copier les tests : TEE_APP=/chemin/complet/vers/cette/copie
export const BANC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : BANC;
// Version testée : la bêta (/beta/) par défaut, ou l'app principale avec TEE_CHEMIN=/
export const CHEMIN = process.env.TEE_CHEMIN || '/beta/';
export const CAPTURES = path.join(BANC, 'docs', 'tests', 'captures');

export const GOLFS = {
  phare: { fichier: 'data.json', nom: 'Le Phare', cle: 'golfPhare', trous: 18, par: 69, depart: 'yellow' },
  ilbarritz: { fichier: 'data-ilbarritz.json', nom: 'Ilbarritz', cle: 'golfIlbarritz', trous: 9, par: 32, depart: 'yellow' },
  chiberta: { fichier: 'data-chiberta.json', nom: 'Chiberta', cle: 'golfChiberta', trous: 18, par: 70, depart: 'yellow' },
  imperatrice: { fichier: 'data-imperatrice.json', nom: "L'Impératrice", cle: 'golfImperatrice', trous: 9, par: 29, depart: 'yellow' },
};

// Le catalogue des parcours de l'app (nombre, noms, villes, régions) : voir outils/catalogue.mjs
export { catalogue, ville, sansAccent };

// Les données d'un parcours : les 4 premiers (GOLFS, contrôlés en détail) ou n'importe quel parcours du catalogue
const memo = {};
export function donnees(id) {
  return (memo[id] ||= JSON.parse(fs.readFileSync(path.join(DEPOT, GOLFS[id]?.fichier || catalogue()[id].file), 'utf8')));
}
export const trou = (id, n) => donnees(id).holes.find(h => h.n === n);
// Le drapeau d'un trou, tel que l'app le place : le dernier point de la ligne de jeu
export const drapeau = (id, n) => trou(id, n).p.at(-1);

// Le départ d'un trou, tel que l'app le place : le repère de la couleur jouée (jaune par défaut depuis le lot 148), sinon le début de la ligne de jeu
export const depart = (id, n, couleur = 'yellow') => (donnees(id).tees || []).find(t => t.h === n && t.c === couleur)?.p || trou(id, n).p[0];

// Coordonnées de la carte (mètres « x, z » du fichier de données) → latitude / longitude.
// C'est l'inverse exact de la projection écrite dans le fichier (proj) : la vraie position du point.
export function versLatLon(id, [x, z]) {
  const p = donnees(id).proj;
  return { latitude: p.lat0 - z / p.my, longitude: p.lon0 + x / p.mx };
}
// Distance de référence, calculée indépendamment de l'app : géodésique sur l'ellipsoïde WGS84 (celui du GPS),
// avec la bibliothèque de C. Karney (précision au nanomètre).
export function distanceVraie(a, b) {
  return geo.Geodesic.WGS84.Inverse(a.latitude, a.longitude, b.latitude, b.longitude).s12;
}
// Points répartis le long de la ligne de jeu, du départ jusqu'à « avant » mètres du drapeau
export function marche(id, n, nb = 6, avant = 8) {
  const L = trou(id, n).p, seg = [];
  let tot = 0;
  for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); seg.push([L[i - 1], L[i], d]); tot += d; }
  const pts = [];
  for (let k = 0; k < nb; k++) {
    let s = (tot - avant) * k / (nb - 1);
    for (const [a, b, d] of seg) { if (s <= d || seg.at(-1)[0] === a) { const t = Math.min(1, s / d); pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); break; } s -= d; }
  }
  return pts;
}

// Messages de la console qui ne sont pas des bugs : le serveur Supabase est volontairement coupé pendant les tests
const ATTENDU = /supabase|ERR_INTERNET_DISCONNECTED|ERR_FAILED|Failed to fetch|Load failed|GPU stall|GL Driver|WebGL: INVALID_ENUM|Unrecognized feature|net::ERR_ABORTED/i;

// Services extérieurs pendant les tests :
// - Supabase (comptes, parties) : coupé, comme sans réseau. Aucune donnée réelle n'est lue ni écrite.
// - Open-Meteo (vent sur la carte de score) : remplacé par une réponse fixe (14 km/h venant de l'ouest), pour des tests reproductibles.
export const VENT = { current: { wind_speed_10m: 14, wind_direction_10m: 270 } };
export async function couperServices(context, j = { supabase: [], meteo: [] }) {
  await context.route(/supabase\.co/, r => { j.supabase.push(`${r.request().method()} ${r.request().url()}`); return r.abort('internetdisconnected'); });
  await context.route(/open-meteo\.com/, r => { j.meteo.push(r.request().url()); return r.fulfill({ json: VENT }); });
  return j;
}

export const test = base.extend({
  journal: [async ({ page, context }, use, info) => {
    const j = { erreurs: [], console: [], requetes: [], supabase: [], meteo: [], geoloc: [] };
    await couperServices(context, j);
    page.on('pageerror', e => j.erreurs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!ATTENDU.test(t)) j.console.push(`[${m.type()}] ${t}`); } });
    page.on('request', r => j.requetes.push(r.url()));
    await use(j);
    await info.attach('journal.json', { body: JSON.stringify(j, null, 2), contentType: 'application/json' });
  }, { auto: true }],
});

// Aucune erreur JavaScript pendant le test
export function sansErreur(journal) {
  expect(journal.erreurs, 'erreurs JavaScript de la page').toEqual([]);
  expect(journal.console.filter(t => t.startsWith('[error]')), 'erreurs dans la console').toEqual([]);
}

export async function ouvrirAccueil(page, chemin = CHEMIN) {
  await page.goto(chemin);
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
}

// L'écran affiché est un mot sur la page (body) : « menu » (écran de départ), « game » (partie), « explore » (Repérage).
// D'autres mots peuvent s'y ajouter : « clubs » pour un joueur connecté, qui peut choisir son club (bêta v117).
// Ouvre un parcours directement (comme un lien ?golf=…) et attend l'écran de départ
export async function ouvrirParcours(page, id, chemin = CHEMIN) {
  await page.goto(`${chemin}?golf=${id}`);
  await page.waitForFunction(() => document.body?.classList.contains('menu'), null, { timeout: 60_000 });
  await expect(page.locator('#start')).toBeVisible();
  await expect(page.locator('#load')).toHaveCount(0, { timeout: 60_000 }); // la 3D calculée par le processeur est lente sur les machines de GitHub
}

// Lance une partie depuis l'écran de départ : 1er trou 1 ou 10 (parcours de 18 trous), 18 ou 9 trous
export async function demarrerPartie(page, { trou: n = 1, trous = null } = {}) {
  const reglages = page.locator('#mTab');
  if (trous) await reglages.locator(`[data-nb="${trous}"]`).click();
  if (n !== 1) await reglages.locator(`[data-st="${n}"]`).click();
  await page.locator('#start').click();
  await page.waitForFunction(() => document.body?.classList.contains('game'), null, { timeout: 30_000 });
  await expect(page.locator('#ball')).toBeVisible();
}

// GPS simulé : place le joueur (latitude / longitude) et attend que l'app ait pris le point.
// TEE_GPS=continu : le point est renvoyé deux fois par seconde, à 2 cm près, comme le fait un vrai téléphone. Sans cela, l'app ne reçoit
// qu'un point par déplacement et les bugs que chaque nouveau point provoque restent invisibles (c'est ainsi que celui du Repérage avait échappé aux essais).
const TICS = new WeakMap();
export async function gps(page, ll, precision = 4) {
  const c = page.context(); clearInterval(TICS.get(c));
  await c.setGeolocation({ ...ll, accuracy: precision });
  if (process.env.TEE_GPS === 'continu') {
    let k = 0; const t = setInterval(() => { c.setGeolocation({ ...ll, latitude: ll.latitude + (++k % 2) * 2e-7, accuracy: precision }).catch(() => clearInterval(t)); }, 500);
    t.unref(); TICS.set(c, t);
  }
  await page.waitForTimeout(120);
}

// Distance affichée en grand (« 469 m AU DRAPEAU »), lue comme le ferait VoiceOver
export async function distanceAffichee(page) {
  const el = page.locator('#remV');
  await expect(el).toHaveAttribute('aria-label', /\d+ mètres/);
  return +(await el.getAttribute('aria-label')).match(/(\d+) mètres/)[1];
}

export async function etatPartie(page, id) {
  return page.evaluate(k => JSON.parse(localStorage.getItem(k)), `${GOLFS[id]?.cle || catalogue()[id].key}.partie.v1`);
}

export async function menuPartie(page, action) {
  await page.locator('#bOpt').click();
  await page.locator(`#gMenu [data-m="${action}"]`).click();
}

// Mouvement réduit (préférence d'accessibilité de l'iPhone) : les animations sont sautées, les tests vont plus vite.
// TEE_ANIM=1 les garde toutes (survol du trou, trait qui se dessine, chiffres qui roulent), comme sur le téléphone de la plupart des joueurs.
export const rapide = { reducedMotion: process.env.TEE_ANIM ? 'no-preference' : 'reduce' };

export function enregistrerCapture(nom) {
  fs.mkdirSync(CAPTURES, { recursive: true });
  return path.join(CAPTURES, nom);
}

// Espion du GPS : compte les demandes de position de l'app (et garde ses fonctions d'erreur, pour simuler une perte de signal)
export async function espionGps(page) {
  await page.addInitScript(() => {
    const g = navigator.geolocation; if (!g) return;
    const w = g.watchPosition.bind(g), c = g.getCurrentPosition.bind(g), x = g.clearWatch.bind(g);
    window.__teeGps = { watch: [], get: [], clear: 0 }; window.__teeErreurGps = [];
    g.watchPosition = (ok, ko, o) => { window.__teeGps.watch.push({ t: performance.now(), o: o || null }); if (ko) window.__teeErreurGps.push(ko); return w(ok, ko, o); };
    g.getCurrentPosition = (ok, ko, o) => { window.__teeGps.get.push({ t: performance.now(), o: o || null }); return c(ok, ko, o); };
    g.clearWatch = id => { window.__teeGps.clear++; return x(id); };
  });
}

// ---------- Gestes de partie ----------
// Depuis le 20 décembre (bêta v54), tout le panneau sombre du bas est le bouton :
// - glisser le bouton jusqu'au bout = la balle est marquée là où se trouve le joueur ; pendant 5 secondes, le bouton ramené à sa place annule (lot 164) ;
// - glisser le panneau vers la gauche découvre le drapeau vert ; le toucher = balle dans le trou ;
// - un toucher court ne note rien (l'app rappelle le geste).
// Le point d'appui : le bouton rond de la piste (bêta v153 : on le glisse jusqu'au bout pour marquer).
export async function pointPanneau(page) {
  const b = await page.locator('#ball .mBo').boundingBox();
  return [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)];
}
export async function appuiPanneau(page, ms) {
  const [x, y] = await pointPanneau(page);
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up();
}
// tirer le bouton de dx points ; lâche: false pour regarder le geste en cours
export async function glisser(page, dx, lache = true) {
  const [x, y] = await pointPanneau(page);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y, { steps: 8 });
  if (lache) await page.mouse.up();
}
const attendrePiste = page => page.waitForFunction(() => !document.getElementById('gBot').classList.contains('note'), null, { timeout: 8000 }).then(() => page.waitForTimeout(450));
// La bulle d'aide du panneau (« Arrivé à ta balle, glisse pour marquer le coup. ») se montre seule les premières fois.
// sansBulleAuto() la fait taire : un test peut alors prouver que c'est bien un simple toucher qui la rappelle.
// À appeler avant de placer le joueur sur le trou.
export async function sansBulleAuto(page) {
  await page.evaluate(() => localStorage.setItem('tee.aideCoup', JSON.stringify({ m: 9, f: 9 })));
}
// Le rappel du geste après un simple toucher sur le panneau. Depuis la bêta v65, c'est la bulle d'aide, pendant 4 secondes,
// et rien d'autre (avant : un second message en bas de l'écran, « Maintenez le panneau… »).
export async function rappelDuGeste(page, sansBalle = false) { // sansBalle : GPS refusé, aucune balle sur la carte, l'app demande d'abord de la placer
  await expect(page.locator('#aideB')).toBeVisible();
  await expect(page.locator('#aideT')).toHaveText(sansBalle ? 'Touche la carte pour placer ta balle.' : 'Arrivé à ta balle, glisse pour marquer le coup.');
  await expect(page.locator('#toast'), 'une seule aide à la fois : pas de second message').toBeHidden();
}
// Marquer la balle : le bouton est glissé jusqu'à droite. Pendant les 5 secondes d'après, la piste sert à annuler (lot 164) :
// on attend qu'elle revienne, comme un joueur qui marche jusqu'à sa balle.
export async function coup(page) {
  await attendrePiste(page); await glisser(page, 340); await page.waitForTimeout(450);
}
// Annuler le coup qui vient d'être marqué : pendant le compte à rebours, le bouton est ramené à sa place (loin du drapeau, le début de la piste ; près du drapeau, le milieu).
export async function annulerCoup(page) {
  await expect(page.locator('#gBot')).toHaveClass(/\bnote\b/); await page.waitForTimeout(350); // le bouton finit d'aller au bout
  const b = await page.locator('#ball').boundingBox(), k = await page.locator('#ball .mBo').boundingBox(), pres = await page.locator('#gBot').evaluate(e => e.classList.contains('pres'));
  await glisser(page, (pres ? b.x + (b.width - k.width) / 2 : b.x + (b.height - k.height) / 2) - k.x);
  await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 1500 }); await page.waitForTimeout(450);
}
// Balle dans le trou : près du drapeau, le bouton est glissé à gauche. Loin du drapeau, ce geste n'existe pas : le trou est fini directement.
export async function dansLeTrou(page) {
  await attendrePiste(page);
  if (await page.locator('#gBot.pres').count()) await glisser(page, -340); else await page.evaluate(() => document.getElementById('holed').click());
  await expect(page.locator('#nextTee')).toBeVisible();
  await page.waitForTimeout(450); // l'app ignore tout toucher pendant 0,4 s : le doigt qui vient de finir le trou ne passe pas au suivant
}
// Réouverture de l'app : l'écran du parcours propose « Reprendre » (partie en cours).
// Après un simple rechargement de la page, l'app revient directement dans la partie : les deux sont acceptés.
export async function reprendre(page, texte) {
  await expect(page.locator('body')).toHaveClass(/\b(menu|game)\b/);
  await expect(page.locator('#load')).toHaveCount(0, { timeout: 60_000 }); // le trait du chargement est parti
  await page.waitForTimeout(500);
  if (/\bgame\b/.test(await page.locator('body').getAttribute('class'))) return;
  if (texte) await expect(page.locator('#menu')).toContainText(texte);
  await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#resume').click();
  await expect(page.locator('body')).toHaveClass(/\bgame\b/);
}
// Joue un trou en 3 coups : 2 balles enregistrées au GPS sur la ligne de jeu, puis dans le trou
export async function jouerTrou(page, id, n) {
  const [, p1, p2] = marche(id, n, 4);
  await gps(page, versLatLon(id, p1));
  await coup(page);
  await gps(page, versLatLon(id, p2));
  await coup(page);
  await gps(page, versLatLon(id, drapeau(id, n))); // au drapeau
  await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/, { timeout: 8000 });
  await dansLeTrou(page);
}

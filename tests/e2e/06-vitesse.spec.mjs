// Vitesse, poids des fichiers, batterie.
// Mesures faites avec Chromium (outils de mesure de Chrome) : 4G lente simulée (150 ms de latence, 1,6 Mbit/s),
// et processeur ralenti 4 fois (ordre de grandeur d'un iPhone ancien face à un ordinateur).
// Attention : ici il n'y a pas de carte graphique, la 3D est calculée par le processeur ; les temps sont donc PESSIMISTES.
import { test, expect, GOLFS, CHEMIN, ouvrirParcours, demarrerPartie, rapide, espionGps, gps, versLatLon, marche, etatPartie } from '../outils/aide.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { BANC } from '../outils/aide.mjs';

test.skip(({ browserName }) => browserName !== 'chromium', 'mesures avec les outils de Chrome');
test.use(rapide);

const MESURES = path.join(BANC, 'docs', 'tests', 'mesures');
function noter(nom, donnees) {
  fs.mkdirSync(MESURES, { recursive: true });
  fs.writeFileSync(path.join(MESURES, `${nom}.json`), JSON.stringify(donnees, null, 1));
  test.info().attach(nom, { body: JSON.stringify(donnees, null, 1), contentType: 'application/json' });
}

async function reseauLent(page, { cpu = 1 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const fichiers = new Map();
  cdp.on('Network.responseReceived', e => fichiers.set(e.requestId, { url: e.response.url, type: e.type, octets: 0 }));
  cdp.on('Network.loadingFinished', e => { const f = fichiers.get(e.requestId); if (f) f.octets = e.encodedDataLength; });
  return { cdp, fichiers };
}
const resume = fichiers => {
  const l = [...fichiers.values()].filter(f => f.url.startsWith('http://127.0.0.1'));
  const total = l.reduce((a, f) => a + f.octets, 0);
  const gros = l.sort((a, b) => b.octets - a.octets).slice(0, 8).map(f => `${(f.octets / 1024).toFixed(0)} Ko  ${f.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, '')}`);
  return { requetes: l.length, kilo_octets: Math.round(total / 1024), plus_gros: gros };
};

test('temps de chargement en 4G lente : accueil, puis chaque parcours', async ({ browser }) => {
  test.setTimeout(600_000);
  const res = {};
  for (const cpu of [1, 4]) {
    for (const cible of ['accueil', ...Object.keys(GOLFS)]) {
      const ctx = await browser.newContext({ ...test.info().project.use, serviceWorkers: 'block', reducedMotion: 'reduce' });
      await ctx.route(/supabase\.co|open-meteo/, r => r.abort());
      const page = await ctx.newPage();
      const { fichiers } = await reseauLent(page, { cpu });
      const t0 = Date.now();
      if (cible === 'accueil') {
        await page.goto(CHEMIN);
        await expect(page.locator('#pickList .hL').first()).toBeVisible({ timeout: 120_000 });
      } else {
        await page.goto(`${CHEMIN}?golf=${cible}`);
        await page.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 180_000 });
        await expect(page.locator('#start')).toBeVisible({ timeout: 60_000 });
      }
      const ms = Date.now() - t0;
      await page.waitForTimeout(1500); // fichiers chargés juste après l'affichage (relief, ombres…)
      res[`${cible} · processeur ×${cpu}`] = { secondes: +(ms / 1000).toFixed(1), ...resume(fichiers) };
      await ctx.close();
    }
  }
  noter('chargement-4g-lente', res);
  for (const [k, v] of Object.entries(res)) console.log(`${k.padEnd(28)} ${String(v.secondes).padStart(5)} s  ${String(v.kilo_octets).padStart(6)} Ko  ${v.requetes} fichiers`);
  // Plafonds larges : ils signalent une régression nette, pas un réglage fin
  expect.soft(res['accueil · processeur ×1'].secondes, 'accueil en 4G lente').toBeLessThan(6);
  expect.soft(res['phare · processeur ×1'].secondes, 'Le Phare en 4G lente').toBeLessThan(20);
});

// Compte les images de la 3D réellement dessinées : une image = un passage de la boucle d'affichage pendant lequel WebGL a dessiné quelque chose
async function compteurImages(page) {
  await page.addInitScript(() => {
    window.__teeImages = 0; let tour = 0, vu = -1;
    (function t() { tour++; requestAnimationFrame(t); })();
    for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const orig = WebGL2RenderingContext.prototype[f];
      WebGL2RenderingContext.prototype[f] = function (...a) { if (vu !== tour) { vu = tour; window.__teeImages++; } return orig.apply(this, a); };
    }
  });
}
const imagesParSeconde = async (page, s = 4) => {
  const a = await page.evaluate(() => window.__teeImages);
  await page.waitForTimeout(s * 1000);
  const b = await page.evaluate(() => window.__teeImages);
  return +((b - a) / s).toFixed(1);
};

test('batterie : la 3D doit s\'arrêter de dessiner quand rien ne bouge', async ({ page }) => {
  await compteurImages(page);
  await espionGps(page);
  const res = {};
  await ouvrirParcours(page, 'phare');
  await page.waitForTimeout(3000);
  res['écran de départ (parcours qui tourne)'] = await imagesParSeconde(page);
  await page.locator('#explore').click();
  await page.waitForTimeout(3000);
  res['Repérage, sans toucher'] = await imagesParSeconde(page);
  await page.goBack().catch(() => {});
  await page.goto(`${CHEMIN}?golf=phare`);
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await page.waitForTimeout(21_500); // le drapeau flotte vingt secondes après le dernier geste, puis la carte se repose
  res['partie, téléphone posé (GPS immobile)'] = await imagesParSeconde(page, 6);
  // le joueur avance : la carte se redessine aussitôt
  const avant = await page.evaluate(() => window.__teeImages), pas = marche('phare', 1, 24).slice(8, 14);
  for (const p of pas) { await gps(page, versLatLon('phare', p)); await page.waitForTimeout(330); }
  expect(await page.evaluate(() => window.__teeImages) - avant, 'chaque nouveau point du GPS se voit tout de suite (six points en 2 secondes ; au repos, 2 images)').toBeGreaterThanOrEqual(5);
  await page.locator('#bOpt').click();
  await page.locator('#gMenu [data-m="carte"]').click();
  await page.waitForTimeout(2000);
  res['partie, carte de score ouverte'] = await imagesParSeconde(page);
  res['GPS : demandes de suivi (watchPosition)'] = await page.evaluate(() => window.__teeGps.watch.length);
  noter('images-par-seconde', res);
  console.log(res);
  // P-08, corrigé le 22 décembre : la carte n'est redessinée que si quelque chose a changé, et une fois par seconde au repos
  for (const k of ['Repérage, sans toucher', 'partie, téléphone posé (GPS immobile)', 'partie, carte de score ouverte'])
    expect.soft(res[k], `images par seconde · ${k}`).toBeLessThanOrEqual(1.3);
});

test('mémoire : les 18 trous parcourus deux fois, pas de fuite', async ({ page }) => {
  test.setTimeout(300_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const tas = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = (await cdp.send('Performance.getMetrics')).metrics; return Math.round(m.find(x => x.name === 'JSHeapUsedSize').value / 1048576 * 10) / 10; };
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const debut = await tas();
  const tours = [];
  for (let tour = 1; tour <= 2; tour++) {
    for (let n = 2; n <= 18; n++) {
      await page.locator('#bOpt').click();
      await page.locator('#gMenu [data-m="carte"]').click();
      await page.locator('#score .h', { hasText: new RegExp(`^${n}$`) }).first().click();
      await expect(page.locator('#gTagT')).toHaveText(new RegExp(`Trou ${n}$`, 'i'));
    }
    await page.locator('#bOpt').click();
    await page.locator('#gMenu [data-m="carte"]').click();
    await page.locator('#score .h', { hasText: /^1$/ }).first().click();
    tours.push(await tas());
  }
  const res = { 'mémoire JavaScript au départ (Mo)': debut, 'après 1 tour des 18 trous': tours[0], 'après 2 tours': tours[1] };
  noter('memoire', res);
  console.log(res);
  expect(tours[1], 'le 2e tour ne doit pas faire grossir la mémoire de plus de 15 %').toBeLessThan(tours[0] * 1.15 + 1);
});

test('réseau pendant une partie au repos : aucune requête inutile', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await page.waitForTimeout(3000);
  const avant = journal.requetes.length;
  await page.waitForTimeout(20_000);
  const pendant = journal.requetes.slice(avant);
  noter('requetes-au-repos', { 'requêtes en 20 s de partie au repos': pendant.length, liste: pendant });
  expect(pendant, 'requêtes pendant 20 s sans rien toucher').toEqual([]);
});

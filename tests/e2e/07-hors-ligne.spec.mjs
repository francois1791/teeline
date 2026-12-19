// Sans réseau sur le parcours : l'app installée sur l'écran d'accueil garde ses fichiers (service worker).
// Ici le service worker est AUTORISÉ (il est bloqué dans les autres tests pour qu'ils restent indépendants).
import { test, expect, sansErreur, rapide, couperServices, marche, versLatLon, gps, coup, etatPartie, reprendre } from '../outils/aide.mjs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { DEPOT } from '../outils/aide.mjs';

test.skip(({ browserName }) => browserName !== 'chromium', 'service worker et mode avion testés avec Chromium');
test.use({ ...rapide, serviceWorkers: 'allow' });

const attendreCache = (page, n) => page.waitForFunction(async n => {
  const ks = await caches.keys(); let t = 0;
  for (const k of ks) t += (await (await caches.open(k)).keys()).length;
  return t >= n;
}, n, { timeout: 60_000, polling: 500 });

test('app principale (celle que l\'app iPhone embarque) : après une 1re visite, tout marche sans réseau, même un parcours jamais ouvert', async ({ page, context, journal }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await attendreCache(page, 30);
  await context.setOffline(true);
  await page.goto('/?golf=chiberta');
  await page.waitForFunction(() => document.body.className === 'menu' && !document.querySelector('#load:not([hidden])'), null, { timeout: 30_000 });
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass('game');
  await context.setOffline(false);
  journal.console = journal.console.filter(t => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(t));
  sansErreur(journal);
});

test('bêta, iPhone qui recharge l\'app en mode avion pendant la partie : la partie revient', async ({ page, context, journal }) => {
  await page.goto('/beta/?golf=phare');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // la 1re visite n'est pas encore sous le contrôle du service worker
  await page.waitForFunction(() => document.body.className === 'menu' && !document.querySelector('#load:not([hidden])'), null, { timeout: 30_000 });
  await page.getByRole('radiogroup', { name: '1er trou' }).getByRole('radio', { name: '1', exact: true }).click().catch(() => {});
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass('game');
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await coup(page);
  await page.waitForTimeout(1500); // fichiers chargés juste après l'affichage (relief, styles)
  await context.setOffline(true);
  await page.reload();
  await reprendre(page, /Trou 1 · 1 coup/);
  expect((await etatPartie(page, 'phare')).shots[1].length).toBe(1);
  await context.setOffline(false);
  journal.console = journal.console.filter(t => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(t));
  sansErreur(journal);
});

test('bascule de la bêta : tout ce que la bêta charge est dans la future liste hors ligne (beta/bascule.py)', async ({ page, journal }) => {
  test.setTimeout(240_000);
  const cache = new Set(JSON.parse(execFileSync('python3', ['-B', '-c', `
import importlib.util, json
s = importlib.util.spec_from_file_location('b', ${JSON.stringify(path.join(DEPOT, 'beta', 'bascule.py'))})
m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
print(json.dumps(m.CACHE + ['fonts/%s.woff2' % p for p in m.POLICES]))`], { encoding: 'utf8' })));
  await page.goto('/beta/');
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  for (const g of ['phare', 'ilbarritz', 'chiberta', 'imperatrice']) {
    await page.goto(`/beta/?golf=${g}`);
    await page.waitForFunction(() => document.body.className === 'menu' && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
    await page.waitForTimeout(1500);
  }
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass('game');
  await page.waitForTimeout(1500);
  const locaux = [...new Set(journal.requetes.map(u => new URL(u)).filter(u => u.hostname === '127.0.0.1').map(u => u.pathname))];
  const absents = locaux.map(p => p.replace(/^\/beta\//, '/').replace(/^\//, '')).map(p => p === '' ? './' : p)
    .filter(p => !cache.has(p) && !cache.has(p.replace(/^index\.html$/, './')) && p !== 'sw.js' && !/^(beta\/)?(manifest\.webmanifest|icon-512\.png)$/.test(p));
  expect(absents, 'fichiers chargés par la bêta mais absents de la liste hors ligne de la bascule').toEqual([]);
});

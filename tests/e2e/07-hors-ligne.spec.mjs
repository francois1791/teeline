// Sans réseau sur le parcours : l'app installée sur l'écran d'accueil garde ses fichiers (service worker).
// Ici le service worker est AUTORISÉ (il est bloqué dans les autres tests pour qu'ils restent indépendants).
import { test, expect, sansErreur, rapide, couperServices, marche, versLatLon, gps, coup, etatPartie, reprendre, catalogue, GOLFS } from '../outils/aide.mjs';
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

// Depuis le 20 décembre, la bêta a des dizaines de parcours, chacun avec sa carte LiDAR (2 à 5 Mo) : trop lourd pour tout garder d'avance.
// Sur le site web, un parcours est donc gardé pour le hors-ligne la première fois qu'on l'ouvre avec du réseau.
// (L'app iPhone, elle, embarque tous les fichiers : elle n'a pas besoin de cette mémoire.)
test('bêta : un parcours jamais ouvert, sans réseau, le dit clairement ; ouvert une fois avec du réseau, il marche ensuite sans', async ({ page, context, journal }) => {
  const id = Object.keys(catalogue()).find(i => !GOLFS[i]); // un parcours ajouté après les 4 premiers
  test.skip(!id, 'cette copie de l\'app n\'a que les 4 premiers parcours');
  const c = catalogue()[id];
  const pret = () => page.waitForFunction(() => document.body.className === 'menu' && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
  await page.goto('/beta/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // la 1re visite n'est pas encore sous le contrôle du service worker
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  await page.waitForTimeout(1000);
  // 1. sans réseau, parcours jamais ouvert : un message et deux boutons, pas une attente sans fin
  await context.setOffline(true);
  await page.goto(`/beta/?golf=${id}`);
  const attente = page.locator('#load');
  await expect(attente).toHaveAttribute('aria-label', 'Pas de réseau');
  await expect(attente.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  await expect(attente.getByRole('button', { name: 'Accueil' })).toBeVisible();
  await attente.getByRole('button', { name: 'Réessayer' }).click(); // toujours sans réseau : le même message revient
  await expect(page.locator('#load')).toHaveAttribute('aria-label', 'Pas de réseau');
  // 2. le réseau revient : « Réessayer » ouvre le parcours, avec sa carte LiDAR
  await context.setOffline(false);
  await page.locator('#load').getByRole('button', { name: 'Réessayer' }).click();
  await pret();
  await expect(page.locator('#mName')).toHaveText(c.short);
  await expect(page.locator('html')).toHaveClass(/\bcarteL\b/);
  await page.waitForTimeout(2000); // fichiers chargés juste après l'affichage (relief, styles)
  // 3. sans réseau à nouveau, app relancée : le parcours s'ouvre encore, avec sa carte, et la partie démarre
  await context.setOffline(true);
  await page.reload();
  await pret();
  await expect(page.locator('html')).toHaveClass(/\bcarteL\b/);
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass('game');
  await context.setOffline(false);
  journal.console = journal.console.filter(t => !/ERR_INTERNET_DISCONNECTED|Failed to load resource|chargement du parcours/.test(t));
  sansErreur(journal);
});

test('bascule de la bêta : l\'accueil et Le Phare, carte comprise, sont dans la future liste hors ligne (beta/bascule.py) ; rien du code de l\'app n\'y manque', async ({ page, journal }) => {
  test.setTimeout(240_000);
  const cache = new Set(JSON.parse(execFileSync('python3', ['-B', '-c', `
import importlib.util, json
s = importlib.util.spec_from_file_location('b', ${JSON.stringify(path.join(DEPOT, 'beta', 'bascule.py'))})
m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
print(json.dumps(m.CACHE + ['fonts/%s.woff2' % p for p in m.POLICES]))`], { encoding: 'utf8' })));
  const pret = () => page.waitForFunction(() => document.body.className === 'menu' && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
  const absents = () => [...new Set(journal.requetes.map(u => new URL(u)).filter(u => u.hostname === '127.0.0.1').map(u => u.pathname))]
    .map(p => p.replace(/^\/beta\//, '/').replace(/^\//, '')).map(p => p === '' ? './' : p)
    .filter(p => !cache.has(p) && !cache.has(p.replace(/^index\.html$/, './')) && p !== 'sw.js' && !/^(beta\/)?(manifest\.webmanifest|icon-512\.png)$/.test(p));
  // 1. l'accueil, Le Phare et une partie : tout ce qui est chargé doit être gardé d'avance
  await page.goto('/beta/');
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  await page.goto('/beta/?golf=phare');
  await pret();
  await page.waitForTimeout(1500);
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass('game');
  await page.waitForTimeout(1500);
  expect(absents(), 'fichiers chargés par l\'accueil ou par Le Phare, absents de la liste hors ligne de la bascule').toEqual([]);
  // 2. les autres parcours : seuls leurs propres fichiers (données, tracé, carte LiDAR) peuvent manquer à la liste ;
  //    ils sont gardés à la première ouverture avec du réseau. Un fichier du code de l'app qui manquerait serait un vrai défaut.
  const autres = Object.keys(catalogue()).filter(i => i !== 'phare').slice(0, 4);
  for (const g of autres) {
    await page.goto(`/beta/?golf=${g}`);
    await pret();
    await page.waitForTimeout(1500);
  }
  const duParcours = p => autres.some(g => p.startsWith(`lidar/${g}/`) || p === catalogue()[g].file || p === `traces/${g}.svg` || p.startsWith(`cartes/${g}`));
  expect(absents().filter(p => !duParcours(p)), 'fichiers du code de l\'app absents de la liste hors ligne de la bascule').toEqual([]);
});

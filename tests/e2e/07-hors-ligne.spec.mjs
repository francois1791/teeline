// Sans réseau sur le parcours : l'app installée sur l'écran d'accueil garde ses fichiers (service worker).
// Ici le service worker est AUTORISÉ (il est bloqué dans les autres tests pour qu'ils restent indépendants).
import { test, expect, sansErreur, rapide, couperServices, marche, versLatLon, gps, coup, etatPartie, reprendre, catalogue, GOLFS } from '../outils/aide.mjs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { DEPOT } from '../outils/aide.mjs';
import { siteModifiable } from '../outils/site-modifiable.mjs';

test.skip(({ browserName }) => browserName !== 'chromium', 'service worker et mode avion testés avec Chromium');
test.use({ ...rapide, serviceWorkers: 'allow' });

// Les copies gardées par l'app. Attention : page.waitForFunction n'attend pas une fonction « async » (elle rend la main tout de suite) ; expect.poll, si.
const boites = page => page.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).length; return o; });
const attendreCache = (page, n) => expect.poll(async () => Object.values(await boites(page)).reduce((a, x) => a + x, 0), { timeout: 60_000, message: `au moins ${n} fichiers gardés` }).toBeGreaterThanOrEqual(n);

test('app principale (celle que l\'app iPhone embarque) : après une 1re visite, tout marche sans réseau, même un parcours jamais ouvert', async ({ page, context, journal }) => {
  await page.goto('/app.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await attendreCache(page, 30);
  await context.setOffline(true);
  await page.goto('/app.html?golf=chiberta');
  await page.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 30_000 });
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass(/\bgame\b/);
  await context.setOffline(false);
  journal.console = journal.console.filter(t => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(t));
  sansErreur(journal);
});

test('bêta, iPhone qui recharge l\'app en mode avion pendant la partie : la partie revient', async ({ page, context, journal }) => {
  await page.goto('/beta/?golf=phare');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // la 1re visite n'est pas encore sous le contrôle du service worker
  await page.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 30_000 });
  await page.getByRole('radiogroup', { name: '1er trou' }).getByRole('radio', { name: '1', exact: true }).click().catch(() => {});
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass(/\bgame\b/);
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
  const pret = () => page.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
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
  await expect(page.locator('body')).toHaveClass(/\bgame\b/);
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
  const pret = () => page.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
  const absents = () => [...new Set(journal.requetes.map(u => new URL(u)).filter(u => u.hostname === '127.0.0.1').map(u => u.pathname))]
    .map(p => p.replace(/^\/beta\//, '/').replace(/^\//, '')).map(p => p === '' || p === 'index.html' ? 'app.html' : p)
    .filter(p => !cache.has(p) && p !== 'sw.js' && !/^(beta\/)?(manifest\.webmanifest|icon-512\.png)$/.test(p));
  // 1. l'accueil, Le Phare et une partie : tout ce qui est chargé doit être gardé d'avance
  await page.goto('/beta/');
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  await page.goto('/beta/?golf=phare');
  await pret();
  await page.waitForTimeout(1500);
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass(/\bgame\b/);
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

// P-17, creusé le 22 décembre. GitHub Pages laisse le navigateur garder chaque fichier 10 minutes. Si une nouvelle version sortait pendant
// ce temps, la nouvelle page se servait des anciens modules : une fonction manquait, et l'app ne s'ouvrait plus jusqu'à la fin des 10 minutes.
test('bêta : une mise en ligne juste après une ouverture ne mélange pas deux versions, l\'app s\'ouvre', async () => {
  const site = await siteModifiable(test.info().project.use);
  try {
    const page = await site.contexte.newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    const accueil = page.locator('#pickList .hL').first();
    await page.goto(`${site.adresse}/beta/`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect(accueil).toBeVisible();
    // la mise en ligne : un module gagne une fonction, et la page s'en sert
    const enLigne = nom => {
      site.ecrire('beta/clubs.js', `${site.lire('beta/clubs.js')}\nexport const ${nom}=1;\n`);
      site.ecrire('beta/index.html', site.lire('beta/index.html').replace(/import \{(?:NEUF\w*,)?CLUB,/, `import {${nom},CLUB,`));
      site.ecrire('beta/sw.js', site.lire('beta/sw.js').replace(/tee-line-beta-v\d+/, 'tee-line-beta-v' + (900 + nom.length)));
      expect(site.lire('beta/index.html')).toContain(`import {${nom},CLUB,`);
    };
    enLigne('NEUF');
    await page.reload();
    await expect(accueil, 'la nouvelle version s\'ouvre').toBeVisible({ timeout: 15_000 });
    expect(await page.content()).toContain('import {NEUF,CLUB,');
    expect(erreurs, 'sans erreur').toEqual([]);
    // sans le service worker (première visite, navigation privée), la page répare elle-même : elle redemande tout et se recharge
    await page.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
    await page.reload();
    await expect(accueil).toBeVisible();
    await page.evaluate(() => sessionStorage.removeItem('tee.melange')); // elle ne se recharge qu'une fois par minute, pour ne jamais tourner en rond
    enLigne('NEUF2');
    await page.goto(`${site.adresse}/beta/?essai=2`);
    await expect(accueil, 'réparée toute seule').toBeVisible({ timeout: 15_000 });
    expect(await page.content()).toContain('import {NEUF2,CLUB,');
  } finally { await site.fermer(); }
});

test('bêta : un parcours déjà ouvert marche encore sans réseau après une mise à jour de l\'app, carte complète', async () => {
  const site = await siteModifiable(test.info().project.use, { garde: 1 }); // le navigateur ne garde rien : seule compte la mémoire de l'app
  try {
    const golf = 'hossegor', pret = p => p.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
    let page = await site.contexte.newPage();
    await page.goto(`${site.adresse}/beta/`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto(`${site.adresse}/beta/?golf=${golf}`);
    await pret(page);
    await page.waitForTimeout(1500); // les copies se rangent
    await page.close();
    // l'app change de version ; le joueur n'ouvre que l'accueil
    site.ecrire('beta/sw.js', site.lire('beta/sw.js').replace(/tee-line-beta-v\d+/, 'tee-line-beta-v999'));
    page = await site.contexte.newPage();
    await page.goto(`${site.adresse}/beta/`);
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
    await expect.poll(async () => Object.keys(await boites(page)).filter(k => k.startsWith('tee-line-beta-')), { message: 'la nouvelle version a remplacé l\'ancienne' }).toEqual(['tee-line-beta-v999']);
    await page.close();
    // au golf, sans réseau
    await site.contexte.setOffline(true);
    page = await site.contexte.newPage();
    await page.goto(`${site.adresse}/beta/?golf=${golf}`);
    await pret(page);
    expect(await page.evaluate(() => document.documentElement.classList.contains('carteL')), 'la carte complète, pas la carte de secours').toBe(true);
  } finally { await site.fermer(); }
});

// Trouvé le 23/12 en vérifiant le lot 130 en ligne : le service worker s'installe pendant la toute première visite et ne gardait pas ce qui était passé avant lui.
for (const [nom, chemin] of [['app principale', '/app.html'], ['bêta', '/beta/']])
  test(`${nom} : le tout premier golf ouvert, sans attendre, se rouvre sans réseau avec sa carte`, async () => {
    const s = await siteModifiable({ ...rapide, serviceWorkers: 'allow' });
    try {
      const pret = p => p.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 40_000 });
      const p = await s.contexte.newPage();
      await p.goto(`${s.adresse}${chemin}?golf=hossegor`);
      await pret(p);
      await expect.poll(() => p.evaluate(async () => (await (await caches.open('tee-parcours')).keys()).filter(k => /hossegor/.test(k.url)).length), { timeout: 40_000, message: 'les fichiers de Hossegor sont gardés' }).toBeGreaterThanOrEqual(8);
      await s.contexte.setOffline(true);
      const q = await s.contexte.newPage();
      await q.goto(`${s.adresse}${chemin}?golf=hossegor`);
      await pret(q);
      expect(await q.evaluate(() => document.documentElement.classList.contains('carteL')), 'carte LiDAR').toBe(true);
    } finally { await s.fermer(); }
  });

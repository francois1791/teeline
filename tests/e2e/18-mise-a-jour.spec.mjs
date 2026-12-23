// La vraie mise à jour, celle que vivent les joueurs : la version en ligne aujourd'hui (origin/main) est déjà ouverte dans leur téléphone,
// avec une partie en cours, puis la version à livrer (celle qu'on teste) sort. Rien ne doit se perdre et l'app doit s'ouvrir.
// Avant de lancer : « git fetch origin main ». Sauté si la version en ligne n'est pas là, ou si c'est déjà celle qu'on teste.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect, rapide, versLatLon, marche, gps, coup, etatPartie, reprendre, demarrerPartie, dansLeTrou, distanceAffichee, BANC, DEPOT } from '../outils/aide.mjs';
import { siteModifiable } from '../outils/site-modifiable.mjs';

test.skip(({ browserName }) => browserName !== 'chromium', 'service worker et mode avion testés avec Chromium');
test.use({ ...rapide, serviceWorkers: 'allow' });

const numero = t => (t.match(/const C='([^']+)'/) || [])[1];
let enLigne = null; const raison = { 'beta/sw.js': '', 'sw.js': '' }; // chaque app a son numéro : la bêta peut être déjà en ligne sans que la principale le soit
test.beforeAll(() => {
  try {
    const noms = execFileSync('git', ['-C', BANC, 'ls-tree', '--name-only', 'origin/main'], { encoding: 'utf8' }).split('\n')
      .filter(f => /^(beta|vitrine|vendor|fonts|traces|langues|img)$|\.(html|js|png|webmanifest)$/.test(f));
    enLigne = fs.mkdtempSync(path.join(os.tmpdir(), 'tee-en-ligne-'));
    const tar = path.join(enLigne, 'code.tar');
    execFileSync('git', ['-C', BANC, 'archive', '-o', tar, 'origin/main', ...noms]);
    execFileSync('tar', ['-xf', tar, '-C', enLigne]); fs.rmSync(tar);
    for (const f of fs.readdirSync(DEPOT)) if (/^(lidar|data.*\.json)$/.test(f)) fs.symlinkSync(fs.realpathSync(path.join(DEPOT, f)), path.join(enLigne, f));
    for (const f in raison) {
      const [a, b] = [enLigne, DEPOT].map(d => numero(fs.readFileSync(path.join(d, f), 'utf8')));
      if (a === b) raison[f] = `la version testée est déjà en ligne (${a})`; else console.log(`  mise à jour essayée : ${a} → ${b}`);
    }
  } catch (e) { for (const f in raison) raison[f] = `version en ligne introuvable : ${String(e.message).split('\n')[0]}`; }
});
test.afterAll(() => { if (enLigne) fs.rmSync(enLigne, { recursive: true, force: true }); });

const pret = page => page.waitForFunction(() => document.body?.classList.contains('menu') && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
const versionGardee = page => page.evaluate(async () => (await caches.keys()).filter(k => k !== 'tee-parcours').sort());

test('bêta : de la version en ligne aujourd\'hui à celle-ci, tout de suite après une ouverture : l\'app s\'ouvre, la partie en cours et les parcours gardés sont là', async () => {
  test.skip(!!raison['beta/sw.js'], raison['beta/sw.js']);
  const site = await siteModifiable(test.info().project.use, { base: enLigne });
  try {
    await site.contexte.grantPermissions(['geolocation']);
    const page = await site.contexte.newPage(), erreurs = [], id = 'phare', autre = 'hossegor';
    page.on('pageerror', e => erreurs.push(e.message));
    // 1. la version en ligne : accueil, un parcours ouvert, puis une partie commencée au Phare
    await page.goto(`${site.adresse}/beta/`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect(page.locator('#pickList .hL').first()).toBeVisible();
    await page.goto(`${site.adresse}/beta/?golf=${autre}`); await pret(page); await page.waitForTimeout(1500);
    await page.goto(`${site.adresse}/beta/?golf=${id}`); await pret(page);
    await demarrerPartie(page);
    const [, p1, p2] = marche(id, 1, 4);
    await gps(page, versLatLon(id, p1)); await coup(page);
    expect((await etatPartie(page, id)).shots[1].length).toBe(1);
    await page.waitForTimeout(1000);
    const avant = await versionGardee(page);
    expect(erreurs, 'la version en ligne marche').toEqual([]);
    // 2. la nouvelle version sort, et le joueur rouvre l'app dans la minute
    site.publier(DEPOT);
    const nouvelle = numero(site.lire('beta/sw.js'));
    let rechargements = 0; page.on('domcontentloaded', () => rechargements++); // pas « framenavigated » : il compte aussi les pas de l'historique, sans rechargement
    const depart = Date.now(); await page.reload();
    await expect.poll(async () => { try { return await page.evaluate(() => typeof teeMelange === 'function' && /\b(menu|game)\b/.test(document.body.className) && !document.querySelector('#load:not([hidden])')); } catch { return false; } },
      { message: 'la nouvelle version s\'ouvre toute seule, sans que le joueur recharge', timeout: 60_000 }).toBe(true);
    console.log(`  ouverte en ${((Date.now() - depart) / 1000).toFixed(1)} s, ${rechargements} chargement(s) de page ; erreurs rencontrées puis réparées : ${JSON.stringify([...new Set(erreurs)])} ; copies d'avant : ${avant.join(', ')}`);
    await page.waitForTimeout(1500); // elle ne tourne pas en rond : plus aucun rechargement
    const total = rechargements; await page.waitForTimeout(2500); expect(rechargements, 'la page ne se recharge plus').toBe(total);
    expect(total, 'au plus une réparation').toBeLessThanOrEqual(2);
    // 3. la partie est toujours là : un coup noté, et on continue
    await reprendre(page, /Trou 1 · 1 coup/);
    expect((await etatPartie(page, id)).shots[1].length).toBe(1);
    await gps(page, versLatLon(id, p2)); await coup(page);
    expect((await etatPartie(page, id)).shots[1].length).toBe(2);
    expect(await distanceAffichee(page)).toBeGreaterThan(20);
    await dansLeTrou(page);
    // 4. la nouvelle version a repris les copies de l'ancienne ; au golf, sans réseau, le parcours ouvert AVANT la mise à jour s'ouvre avec sa carte
    await expect.poll(() => versionGardee(page), { message: 'la nouvelle version a remplacé l\'ancienne', timeout: 60_000 }).toEqual([nouvelle]);
    erreurs.length = 0;
    await site.contexte.setOffline(true);
    const seule = await site.contexte.newPage(); seule.on('pageerror', e => erreurs.push(e.message));
    await seule.goto(`${site.adresse}/beta/?golf=${autre}`); await pret(seule);
    expect(await seule.evaluate(() => document.documentElement.classList.contains('carteL')), 'la carte complète, pas la carte de secours').toBe(true);
    await seule.goto(`${site.adresse}/beta/`);
    await expect(seule.locator('#pickList .hL').first(), 'l\'accueil aussi').toBeVisible();
    expect(erreurs).toEqual([]);
  } finally { await site.fermer(); }
});

test('app principale : de la version en ligne aujourd\'hui à celle-ci, avec une partie en cours', async () => {
  test.skip(!!raison['sw.js'], raison['sw.js']);
  const site = await siteModifiable(test.info().project.use, { base: enLigne });
  try {
    await site.contexte.grantPermissions(['geolocation']);
    const page = await site.contexte.newPage(), erreurs = [], id = 'phare';
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(`${site.adresse}/app.html`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto(`${site.adresse}/app.html?golf=${id}`); await pret(page);
    await page.locator('#start').click();
    await expect(page.locator('body')).toHaveClass(/\bgame\b/);
    const cle = await page.evaluate(() => Object.keys(localStorage).filter(k => /partie/.test(k)));
    site.publier(DEPOT);
    const nouvelle = numero(site.lire('sw.js'));
    // l'app reste ouverte pendant que la nouvelle version s'installe : elle continue sans rien mélanger
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
    await page.reload(); await expect(page.locator('body')).toHaveClass(/\b(menu|game)\b/, { timeout: 60_000 });
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => /partie/.test(k)))).toEqual(cle);
    // la nouvelle version finit de s'installer (elle attend son tour, ou elle a déjà pris la main)
    await expect.poll(() => page.evaluate(async n => { const r = await navigator.serviceWorker.getRegistration(); return !r.installing && (!!r.waiting || (await caches.keys()).includes(n)); }, nouvelle), { timeout: 60_000 }).toBe(true);
    // fermée puis rouverte : la nouvelle version sert
    await page.close(); await new Promise(r => setTimeout(r, 2000)); // l'ancienne version ne laisse sa place qu'une fois la page vraiment fermée
    let neuve = await site.contexte.newPage(); neuve.on('pageerror', e => erreurs.push(e.message));
    await neuve.goto(`${site.adresse}/app.html`);
    await expect.poll(() => versionGardee(neuve), { message: 'une seule version gardée', timeout: 60_000 }).toEqual([nouvelle]);
    await neuve.goto(`${site.adresse}/app.html?golf=${id}`);
    await expect(neuve.locator('body')).toHaveClass(/\b(menu|game)\b/, { timeout: 60_000 });
    expect(erreurs, 'sans erreur').toEqual([]);
  } finally { await site.fermer(); }
});

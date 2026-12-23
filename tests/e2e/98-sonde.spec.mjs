// Corrections demandées après le test complet (19 décembre) : P-01 (GPS d'iOS dans l'app), P-03 (liens dans l'app), P-05 (raison du GPS visible).
// Depuis le 20 décembre, tout le panneau sombre du bas est le bouton : la raison s'y écrit en clair plein, un carré vermillon devant,
// et dans l'app iPhone un toucher court sur « GPS refusé · réglages » ouvre les réglages (l'appui long marque toujours la balle).
// Dans un navigateur : le GPS du navigateur, comme avant. Pour l'app iPhone : un faux « Capacitor » (le pont entre la page et iOS)
// remplace le module Geolocation d'iOS, pour vérifier que la page ne touche plus au GPS du navigateur.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, sansErreur, couperServices, ouvrirParcours, ouvrirAccueil, demarrerPartie, versLatLon, marche, gps, distanceAffichee, etatPartie, rapide, CHEMIN, DEPOT, enregistrerCapture, appuiPanneau, rappelDuGeste } from '../outils/aide.mjs';

// Ces essais visent l'app corrigée (PR 37). Une copie de l'app sans ces corrections n'a pas « window.TeeGeo » dans sa page :
// les essais sont alors sautés, avec cette raison, au lieu d'échouer. Pour tester la branche de correction avant sa fusion :
// TEE_APP=/chemin/vers/cette/copie npx playwright test e2e/10-corrections.spec.mjs --project=chromium
const CORRIGEE = /window\.TeeGeo\s*=/.test(fs.readFileSync(path.join(DEPOT, CHEMIN, 'index.html'), 'utf8'));
test.skip(!CORRIGEE, 'corrections du GPS absentes de cette copie de l\'app (PR 37 pas encore fusionnée ici)');
test.use(rapide);

const sous = page => page.locator('#remS');
const VERMILLON = 'rgb(228, 87, 46)';
// la raison est mise en avant : pleine opacité (« au drapeau » est à 62 %) et carré vermillon devant
const enAvant = page => sous(page).evaluate(e => ({ opacite: getComputedStyle(e).opacity, carre: getComputedStyle(e, '::before').backgroundColor, large: getComputedStyle(e, '::before').width }));
const surLeTrou = () => versLatLon('phare', marche('phare', 1, 5)[2]);

// Faux pont iOS : il enregistre les appels de la page et laisse le test envoyer des positions ou des erreurs, comme le module.
async function fauxIphone(page, permission = 'granted') {
  await page.addInitScript(perm => {
    const F = window.__fauxGeo = { appels: [], suivis: [], perm, navigateur: 0 };
    const g = navigator.geolocation;
    if (g) { g.watchPosition = () => { F.navigateur++; return 0; }; g.getCurrentPosition = () => { F.navigateur++; }; }
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { Geolocation: {
      watchPosition(o, cb) { const id = 'suivi-' + F.suivis.length; F.appels.push(['watchPosition', o]); F.suivis.push({ id, cb, actif: true }); return id; },
      clearWatch(o) { F.appels.push(['clearWatch', o]); const s = F.suivis.find(x => x.id === o.id); if (s) s.actif = false; return Promise.resolve(); },
      checkPermissions() { F.appels.push(['checkPermissions']); return Promise.resolve({ location: F.perm, coarseLocation: F.perm }); },
      getCurrentPosition(o) { F.appels.push(['getCurrentPosition', o]); return new Promise(() => {}); },
    } } };
    F.point = (latitude, longitude, accuracy = 4) => F.suivis.filter(s => s.actif).forEach(s => s.cb({ timestamp: Date.now(), coords: { latitude, longitude, accuracy } }));
    // comme le module : l'erreur part à tous les suivis ; un délai dépassé les arrête tous
    F.erreur = code => { F.suivis.filter(s => s.actif).forEach(s => s.cb(null, { code, message: 'erreur simulée' })); if (code.endsWith('-0010')) F.suivis.forEach(s => { s.actif = false; }); };
  }, permission);
}
const appels = (page, nom) => page.evaluate(n => window.__fauxGeo.appels.filter(a => a[0] === n).map(a => a[1] || null), nom);

test.describe('navigateur (P-05)', () => {
  test('GPS normal : distance « au drapeau », rien de mis en avant', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await gps(page, surLeTrou());
    await expect(sous(page)).toHaveText('au drapeau');
    await expect(sous(page)).not.toHaveClass(/gpsKo/);
    expect((await enAvant(page)).carre, 'pas de carré vermillon quand le GPS marche').not.toBe(VERMILLON);
    sansErreur(journal);
  });

  test('GPS normal : l\'appui long sur le panneau marque toujours la balle, un toucher court ne note rien', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await gps(page, surLeTrou());
    await expect(sous(page)).toHaveText('au drapeau');
    await page.waitForTimeout(1100);
    await appuiPanneau(page, 60);
    await rappelDuGeste(page);
    expect((await etatPartie(page, 'phare'))?.shots?.[1]?.length ?? 0, 'un toucher court ne note rien').toBe(0);
    await appuiPanneau(page, 950);
    await expect(page.locator('#remN')).toHaveText('1er coup noté');
    await expect.poll(async () => (await etatPartie(page, 'phare'))?.shots?.[1]?.length ?? 0).toBe(1);
    sansErreur(journal);
  });

  test('GPS approximatif : écrit sous la distance, mis en avant', async ({ page, journal }) => {
    await page.context().setGeolocation({ latitude: 43.4918, longitude: -1.545, accuracy: 3000 });
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await expect(sous(page)).toHaveText('GPS approximatif');
    await expect(sous(page)).toHaveClass(/gpsKo/);
    expect(await enAvant(page)).toEqual({ opacite: '1', carre: VERMILLON, large: '9px' });
    await expect(sous(page).locator('.regl')).toHaveCount(0);
    sansErreur(journal);
  });

  test('loin du golf : « hors du golf · … km », puis retour normal sur le parcours', async ({ page, journal }) => {
    await page.context().setGeolocation({ latitude: 48.8566, longitude: 2.3522, accuracy: 5 }); // Paris
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await expect(sous(page)).toHaveText(/^hors du golf · \d+ km$/);
    await expect(sous(page)).toHaveClass(/gpsKo/);
    await gps(page, surLeTrou());
    await expect(sous(page)).toHaveText('au drapeau');
    await expect(sous(page)).not.toHaveClass(/gpsKo/);
    sansErreur(journal);
  });

  test('localisation refusée : « GPS refusé », la partie reste jouable', async ({ browser }) => {
    const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], reducedMotion: 'reduce', serviceWorkers: 'block' });
    await couperServices(ctx);
    const page = await ctx.newPage();
    const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
    try {
      await ouvrirParcours(page, 'phare');
      await demarrerPartie(page);
      await expect(sous(page)).toHaveText('GPS refusé');
      await expect(sous(page)).toHaveClass(/gpsKo/);
      await expect(sous(page)).not.toHaveClass(/gpsReg/); // dans un navigateur, pas de lien vers les réglages
      // toucher la carte place la balle (mode démo) : la distance s'affiche, la raison s'efface (lot 122)
      const c = await page.locator('#view canvas').first().boundingBox();
      await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
      await expect(page.locator('#remV')).toHaveAttribute('aria-label', /\d+ mètres/);
      await expect(sous(page)).toHaveText('au drapeau');
      expect(erreurs).toEqual([]);
    } finally { await ctx.close(); }
  });
});

test.describe('app iPhone simulée (P-01, P-03, P-05)', () => {
  test('le GPS d\'iOS remplace celui du navigateur ; une position sur le trou donne la distance', async ({ page, journal }) => {
    await fauxIphone(page);
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    const w = await appels(page, 'watchPosition');
    expect(w.length, 'un seul suivi de position').toBe(1);
    expect(w[0], 'délai long donné au module (le sien serait de 5 s)').toEqual({ enableHighAccuracy: true, timeout: 120000 });
    const ll = surLeTrou();
    await page.evaluate(([a, b]) => window.__fauxGeo.point(a, b), [ll.latitude, ll.longitude]);
    await expect(sous(page)).toHaveText('au drapeau');
    await expect(page.locator('#gTagG')).toHaveClass(/\bok\b/);
    expect(await distanceAffichee(page)).toBeGreaterThan(50);
    expect(await page.evaluate(() => window.__fauxGeo.navigateur), 'GPS du navigateur jamais appelé (pas de 2e demande « localhost »)').toBe(0);
    sansErreur(journal);
  });

  test('GPS refusé : « GPS refusé · réglages », un toucher court ouvre les réglages', async ({ page, journal }) => {
    await fauxIphone(page, 'denied');
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await page.evaluate(() => window.__fauxGeo.erreur('OS-PLUG-GLOC-0003'));
    await expect(sous(page)).toHaveText('GPS refusé · réglages');
    await expect(sous(page)).toHaveClass(/gpsKo/);
    await expect(sous(page)).toHaveClass(/gpsReg/);
    expect(await enAvant(page)).toEqual({ opacite: '1', carre: VERMILLON, large: '9px' });
    const lien = sous(page).locator('.regl');
    await expect(lien).toHaveText('réglages');
    await expect(lien).toHaveCSS('text-decoration-line', 'underline');
    await page.screenshot({ path: enregistrerCapture('corrections/iphone-position-refusee.png') });
    // on compte les ouvertures des réglages (la vraie fonction demande l'adresse « app-settings: », qu'iOS ouvre)
    await page.evaluate(() => { window.__regl = 0; window.__reglVrai = window.TeeGeo.reglages; window.TeeGeo.reglages = () => { window.__regl++; }; });
    const ouvertures = () => page.evaluate(() => window.__regl);
    const b = await lien.boundingBox(), p = await page.locator('#gBot').boundingBox();
    const toucher = async (x, y, ms) => { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
    // toucher court ailleurs sur le panneau : le rappel habituel, pas les réglages
    await toucher(p.x + p.width - 40, p.y + p.height - 40, 60);
    await rappelDuGeste(page);
    expect(await ouvertures()).toBe(0);
    // toucher court sur la raison : les réglages
    await toucher(b.x + b.width / 2, b.y + b.height / 2, 60);
    await expect.poll(ouvertures).toBe(1);
    // appui long sur la raison : c'est le geste « marquer la balle » (ici refusé : pas de balle posée), pas les réglages
    await toucher(b.x + b.width / 2, b.y + b.height / 2, 1000);
    await expect(page.locator('#toast')).toContainText('Touchez la carte');
    expect(await ouvertures()).toBe(1);
    // la vraie fonction ne casse rien dans un navigateur (elle ne fait quelque chose que dans l'app)
    await page.evaluate(() => { window.TeeGeo.reglages = window.__reglVrai; window.TeeGeo.reglages(); });
    await page.waitForTimeout(300);
    expect(page.url(), 'la page de partie reste ouverte').toContain('golf=phare');
    // puis l'accord est donné dans les réglages : la position revient, tout redevient normal
    const ll = surLeTrou();
    await page.evaluate(([a, b]) => window.__fauxGeo.point(a, b), [ll.latitude, ll.longitude]);
    await expect(sous(page)).toHaveText('au drapeau');
    await expect(sous(page)).not.toHaveClass(/gpsKo/);
    await expect(sous(page).locator('.regl')).toHaveCount(0);
    expect(journal.erreurs).toEqual([]);
  });  test('sonde refus : « GPS refusé · réglages », un toucher court ouvre les réglages', async ({ page, journal }) => {
    await fauxIphone(page, 'denied');
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await page.evaluate(() => window.__fauxGeo.erreur('OS-PLUG-GLOC-0003'));
    await expect(sous(page)).toHaveText('GPS refusé · réglages');
    await expect(sous(page)).toHaveClass(/gpsKo/);
    await expect(sous(page)).toHaveClass(/gpsReg/);
    console.log('§ KO', await page.evaluate(() => { const e=document.querySelector('#remS'),b=getComputedStyle(e,'::before'); return JSON.stringify({c:e.className,h:e.innerHTML,bg:b.backgroundColor,w:b.width,h2:b.height,ct:b.content,ac:getComputedStyle(e).getPropertyValue('--ac'),x:e.getBoundingClientRect().x}); }));
    console.log('§PHOTO ' + (await page.locator('#gBot').screenshot({ type: 'jpeg', quality: 50 })).toString('base64'));
    const lien = sous(page).locator('.regl');
    await expect(lien).toHaveText('réglages');
    await expect(lien).toHaveCSS('text-decoration-line', 'underline');
    await page.screenshot({ path: enregistrerCapture('corrections/iphone-position-refusee.png') });
    // on compte les ouvertures des réglages (la vraie fonction demande l'adresse « app-settings: », qu'iOS ouvre)
    await page.evaluate(() => { window.__regl = 0; window.__reglVrai = window.TeeGeo.reglages; window.TeeGeo.reglages = () => { window.__regl++; }; });
    const ouvertures = () => page.evaluate(() => window.__regl);
    const b = await lien.boundingBox(), p = await page.locator('#gBot').boundingBox();
    const toucher = async (x, y, ms) => { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
    // toucher court ailleurs sur le panneau : le rappel habituel, pas les réglages
    await toucher(p.x + p.width - 40, p.y + p.height - 40, 60);
    await rappelDuGeste(page);
    expect(await ouvertures()).toBe(0);
    // toucher court sur la raison : les réglages
    await toucher(b.x + b.width / 2, b.y + b.height / 2, 60);
    await expect.poll(ouvertures).toBe(1);
    // appui long sur la raison : c'est le geste « marquer la balle » (ici refusé : pas de balle posée), pas les réglages
    await toucher(b.x + b.width / 2, b.y + b.height / 2, 1000);
    await expect(page.locator('#toast')).toContainText('Touchez la carte');
    expect(await ouvertures()).toBe(1);
    // la vraie fonction ne casse rien dans un navigateur (elle ne fait quelque chose que dans l'app)
    await page.evaluate(() => { window.TeeGeo.reglages = window.__reglVrai; window.TeeGeo.reglages(); });
    await page.waitForTimeout(300);
    expect(page.url(), 'la page de partie reste ouverte').toContain('golf=phare');
    // puis l'accord est donné dans les réglages : la position revient, tout redevient normal
    const ll = surLeTrou();
    await page.evaluate(([a, b]) => window.__fauxGeo.point(a, b), [ll.latitude, ll.longitude]);
    await expect(sous(page)).toHaveText('au drapeau');
    await expect(sous(page)).not.toHaveClass(/gpsKo/);
    await expect(sous(page).locator('.regl')).toHaveCount(0);
    expect(journal.erreurs).toEqual([]);
  });

  test('GPS coupé pour tout l\'iPhone : « GPS coupé · réglages »', async ({ page, journal }) => {
    await fauxIphone(page, 'denied');
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await page.evaluate(() => window.__fauxGeo.erreur('OS-PLUG-GLOC-0007'));
    await expect(sous(page)).toHaveText('GPS coupé · réglages');
    sansErreur(journal);
  });

  test('délai du module dépassé : le suivi est relancé, sans message', async ({ page, journal }) => {
    await fauxIphone(page);
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await page.evaluate(() => window.__fauxGeo.erreur('OS-PLUG-GLOC-0010'));
    await expect.poll(async () => (await appels(page, 'watchPosition')).length, { timeout: 5000 }).toBe(2);
    await expect(sous(page)).toHaveText('attente du GPS');
    const ll = surLeTrou();
    await page.evaluate(([a, b]) => window.__fauxGeo.point(a, b), [ll.latitude, ll.longitude]);
    await expect(sous(page)).toHaveText('au drapeau');
    sansErreur(journal);
  });

  test('aucun point 20 s après l\'accord : « GPS indisponible » mis en avant, puis retour quand le point arrive', async ({ page, journal }) => {
    test.setTimeout(90_000);
    await fauxIphone(page);
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await expect(sous(page)).toHaveText('attente du GPS');
    await expect(sous(page)).toHaveText('GPS indisponible', { timeout: 30_000 });
    await expect(sous(page)).toHaveClass(/gpsKo/);
    const ll = surLeTrou();
    await page.evaluate(([a, b]) => window.__fauxGeo.point(a, b), [ll.latitude, ll.longitude]);
    await expect(sous(page)).toHaveText('au drapeau');
    sansErreur(journal);
  });

  test('accueil : position lue seulement si déjà permise (aucune question)', async ({ page, journal }) => {
    await fauxIphone(page, 'prompt');
    await ouvrirAccueil(page);
    await expect.poll(async () => (await appels(page, 'checkPermissions')).length).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    expect(await appels(page, 'getCurrentPosition'), 'pas de demande de position sur l\'accueil').toEqual([]);
    expect(await appels(page, 'watchPosition')).toEqual([]);
    const p2 = await page.context().newPage();
    await fauxIphone(p2, 'granted');
    await ouvrirAccueil(p2);
    await expect.poll(async () => (await appels(p2, 'getCurrentPosition')).length).toBe(1);
    expect((await appels(p2, 'getCurrentPosition'))[0]).toEqual({ enableHighAccuracy: false, timeout: 120000 });
    sansErreur(journal);
  });

  test('« Confidentialité » (en bas des réglages) s\'ouvre dans l\'app, et ‹ ramène à Tee Line (P-03)', async ({ page, journal }) => {
    await fauxIphone(page, 'prompt');
    await page.goto(CHEMIN);
    await page.locator('.memB').first().click();
    await expect(page.locator('#acc')).toBeVisible();
    let onglet = false; page.context().on('page', () => { onglet = true; });
    await page.getByRole('link', { name: 'Confidentialité' }).click();
    await page.waitForURL(/confidentialite\.html$/);
    await expect(page.getByRole('heading', { name: 'Vos données' })).toBeVisible();
    expect(onglet, 'pas de nouvel onglet').toBe(false);
    await page.locator('.back').filter({ visible: true }).click(); // la page a une flèche par langue, une seule se voit
    await page.waitForURL(u => !/confidentialite/.test(u.href));
    await expect(page.locator('#pickList .hL').first()).toBeVisible();
    sansErreur(journal);
  });

  test('dans un navigateur, « Confidentialité » garde son nouvel onglet', async ({ page, journal }) => {
    await page.goto(CHEMIN);
    await page.locator('.memB').first().click();
    await expect(page.locator('#acc')).toBeVisible();
    const [onglet] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('link', { name: 'Confidentialité' }).click()]);
    await onglet.waitForLoadState();
    expect(onglet.url()).toMatch(/confidentialite\.html$/);
    expect(page.url()).not.toMatch(/confidentialite/);
    sansErreur(journal);
  });
});

test('raisons sur une ligne sur un petit iPhone (375 points)', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await couperServices(ctx);
  const page = await ctx.newPage();
  try {
    await fauxIphone(page, 'denied');
    await ouvrirParcours(page, 'phare');
    // comme sur l'iPhone : le refus arrive avant « Départ » ; la balle est alors posée au départ du trou, la distance s'affiche
    await page.evaluate(() => window.__fauxGeo.erreur('OS-PLUG-GLOC-0003'));
    await demarrerPartie(page);
    const mesure = async texte => {
      await expect(sous(page)).toHaveText(texte);
      const m = await sous(page).evaluate(e => ({ texte: e.scrollWidth, place: e.clientWidth, fin: Math.round(e.querySelector('.regl').getBoundingClientRect().right), ecran: innerWidth }));
      console.log(texte, m);
      expect(m.texte, `${texte} : pas coupé par « … »`).toBeLessThanOrEqual(m.place);
      expect(m.fin, `${texte} : dans l'écran`).toBeLessThanOrEqual(m.ecran - 24);
    };
    await mesure('GPS refusé · réglages');
    expect(await distanceAffichee(page), 'distance depuis le départ du trou').toBeGreaterThan(100);
    await page.screenshot({ path: enregistrerCapture('corrections/iphone-se-localisation.png') });
    await page.evaluate(() => window.__fauxGeo.erreur('OS-PLUG-GLOC-0007'));
    await mesure('GPS coupé · réglages');
  } finally { await ctx.close(); }
});

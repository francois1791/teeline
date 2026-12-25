// Bugs trouvés par les deux contrôles de la nuit du 25 décembre (« œil neuf » et contrôle design).
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, demarrerPartie, etatPartie, gps, versLatLon, marche, coup, jouerTrou, donnees, GOLFS, CHEMIN, reprendre, espionGps, distanceAffichee, rapide, couperServices } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'imperatrice';
async function unCoup(page) { await ouvrirParcours(page, ID); await demarrerPartie(page); await gps(page, versLatLon(ID, marche(ID, 1, 4)[1])); await coup(page); await expect.poll(async () => (await etatPartie(page, ID)).shots[1]?.length).toBe(1); }

test('« Abandonner » tenu trois secondes : aucune nouvelle partie ne démarre quand le doigt se lève', async ({ page, journal, browserName }) => {
  test.skip(browserName !== 'chromium', 'un vrai doigt simulé ne se commande que dans Chromium');
  await unCoup(page);
  await page.locator('#bOpt').click(); await page.locator('#gMenu [data-m="exit"]').click();
  const b = page.locator('#sxAb'); await expect(b).toBeVisible(); await page.waitForTimeout(400);
  const r = await b.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2, cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(3000);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(1200);
  await expect(page.locator('body')).toHaveClass(/\bmenu\b/); expect(await etatPartie(page, ID)).toBeNull();
  await page.locator('#start').click(); await expect(page.locator('body')).toHaveClass(/\bgame\b/); // un vrai toucher, ensuite, marche
  sansErreur(journal);
});

test('« Abandonner » à l\'accueil : une vraie question, un double appui n\'efface rien', async ({ page, journal }) => {
  await unCoup(page); await page.goto(CHEMIN); const ab = page.locator('#pickList .hAb'); await expect(ab).toBeVisible(); await page.waitForTimeout(900);
  const r = await ab.boundingBox(); await page.mouse.dblclick(r.x + r.width / 2, r.y + r.height / 2, { delay: 40 }); await page.waitForTimeout(500);
  expect((await etatPartie(page, ID))?.shots[1]?.length).toBe(1);
  if (await page.locator('#cfm').isHidden()) await ab.click();
  await expect(page.getByRole('dialog', { name: 'Abandonner ?' })).toContainText('Elle sera effacée.');
  await page.locator('#cfmNo').click(); await expect(page.locator('#cfm')).toBeHidden(); await expect(ab).toBeVisible();
  await ab.click(); await page.locator('#cfmOk').click(); await expect(ab).toHaveCount(0); expect(await etatPartie(page, ID)).toBeNull();
  sansErreur(journal);
});

test('chercher « anglet » : Anglet avant l\'Angleterre', async ({ page, journal }) => {
  await page.context().setGeolocation({ latitude: 51.5, longitude: -.12, accuracy: 5 }); // à Londres, les 37 parcours anglais sont les plus proches
  await ouvrirAccueil(page); await page.waitForTimeout(1200); await page.locator('#pickList [data-act="all"]').click(); const q = page.getByRole('searchbox', { name: 'Chercher un parcours' });
  await q.fill('anglet'); const L = page.locator('.hAllT .hRow s'); await expect(L.first()).toHaveText(/Anglet/);
  await q.fill('angleterre'); await expect(page.locator('.hAllT .hRow').nth(20)).toBeVisible();
  sansErreur(journal);
});

test('GPS perdu en pleine partie : la distance pâlit et l\'app le dit, puis tout revient', async ({ page, journal }) => {
  await espionGps(page); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 5)[2])); const d = await distanceAffichee(page); await expect(page.locator('#remS')).toHaveText('au drapeau');
  await page.evaluate(() => window.__teeErreurGps.forEach(f => f({ code: 2, message: 'perdu', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 })));
  await expect(page.locator('#remS')).toHaveText('GPS perdu'); await expect(page.locator('#remV')).toHaveAttribute('aria-label', `${d} mètres`);
  expect(+(await page.locator('#remV').evaluate(e => getComputedStyle(e).opacity))).toBeLessThan(.6);
  await gps(page, versLatLon('phare', marche('phare', 1, 5)[3])); await expect(page.locator('#remS')).toHaveText('au drapeau');
  await expect.poll(() => page.locator('#remV').evaluate(e => +getComputedStyle(e).opacity)).toBe(1);
  sansErreur(journal);
});

test('GPS muet, sans aucune erreur du téléphone : l\'app s\'en aperçoit seule', async ({ page, journal }) => {
  await page.addInitScript(() => { const g = navigator.geolocation, w = g.watchPosition.bind(g), c = g.getCurrentPosition.bind(g); window.__muet = false;
    g.watchPosition = (ok, ko, o) => w(p => { if (!window.__muet) ok(p); }, ko, o); g.getCurrentPosition = (ok, ko, o) => window.__muet ? setTimeout(() => ko({ code: 3 }), 200) : c(ok, ko, o); });
  await page.clock.install(); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 5)[2])); await expect(page.locator('#remS')).toHaveText('au drapeau');
  await page.clock.fastForward(60_000); await page.waitForTimeout(500); await expect(page.locator('#remS'), 'immobile une minute, le GPS répond : rien à dire').toHaveText('au drapeau');
  await page.evaluate(() => { window.__muet = true; }); await page.clock.fastForward(60_000); await page.clock.runFor(1000);
  await expect(page.locator('#remS')).toHaveText('GPS perdu');
  sansErreur(journal);
});

for (const w of [320, 393]) test(`fin de partie, coups à 25 m de la ligne : aucun tracé ne sort de sa colonne (${w} points)`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: w === 320 ? 568 : 852 });
  const D = donnees('phare'), t0 = Date.now() - 4 * 3600e3, strokes = {}, done = {}, shots = {};
  for (const h of D.holes) { const a = h.p[0], b = h.p.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]); done[h.n] = h.n < 18; if (h.n === 18) continue; strokes[h.n] = 3;
    shots[h.n] = [[.4, h.n % 2 ? 40 : -40], [.8, h.n % 2 ? -40 : 40], [1, 0]].map(([f, e], k) => [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / L * e, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / L * e, '', null, t0 + k]); }
  await page.addInitScript(([k, g]) => { if (!sessionStorage.getItem('pose')) { localStorage.setItem(k, JSON.stringify(g)); sessionStorage.setItem('pose', '1'); } }, [`${GOLFS.phare.cle}.partie.v1`, { start: 1, i: 17, strokes, shots, done, tee: 'white', id: '11111111-2222-4333-8444-555555555555', t0, vu: Date.now() - 6e4, col: '#3ba7ff' }]);
  await page.goto(`${CHEMIN}?golf=phare`); await reprendre(page); await jouerTrou(page, 'phare', 18); await page.locator('#nextTee').click(); await expect(page.locator('.trG svg')).toHaveCount(18);
  const pire = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.trG')].flatMap(g => { const c = [...g.nextElementSibling.children].slice(1, 10); return [...g.querySelectorAll('svg')].flatMap((s, i) => { const b = c[i].getBoundingClientRect(); return [...s.querySelectorAll('circle')].map(o => { const r = o.getBoundingClientRect(); return Math.max(b.left - r.left, r.right - b.right); }); }); })));
  expect(pire, 'points de dépassement').toBeLessThanOrEqual(0.5);
});

test('GPS refusé, partie reprise : l\'app dit de toucher la carte, jusqu\'à ce que la balle soit posée', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], reducedMotion: 'reduce', serviceWorkers: 'block' }); await couperServices(ctx);
  const page = await ctx.newPage();
  try {
    await ouvrirParcours(page, ID); await demarrerPartie(page); await page.mouse.click(190, 130); await page.waitForTimeout(300); await coup(page);
    await expect.poll(async () => (await etatPartie(page, ID))?.shots[1]?.length).toBe(1);
    await page.goto(`${CHEMIN}?golf=${ID}`); await reprendre(page); await page.waitForTimeout(1500);
    await expect(page.locator('#aideB')).toBeVisible(); await expect(page.locator('#aideB')).toHaveText('Touche la carte pour placer ta balle.');
    await page.mouse.click(188, 250); await expect(page.locator('#aideB')).toBeHidden(); await expect(page.locator('#remV')).toHaveAttribute('aria-label', /mètres/);
  } finally { await ctx.close(); }
});

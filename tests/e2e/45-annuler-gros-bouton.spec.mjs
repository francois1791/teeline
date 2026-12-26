// Annuler un coup sur le gros bouton (lot 164, choix de francois du 26 décembre : « la barre se vide »).
// Le coup marqué, le bouton attend au bout de la piste cinq secondes, la couleur se vide vers lui, et le ramener à sa place annule. Le tableau de score reste à l'écran.
// Près du drapeau, ramené au milieu il annule, emmené jusqu'au drapeau il finit le trou, et le doigt posé ailleurs que sur lui fait le geste d'habitude.
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
import { test, expect, rapide, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, drapeau, gps, glisser, pointPanneau, etatPartie, sansBulleAuto, enregistrerCapture } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'phare', P = marche(ID, 1, 9), PIN = drapeau(ID, 1);
const aller = (page, p) => gps(page, versLatLon(ID, p));
const balles = async page => ((await etatPartie(page, ID))?.shots?.[1] || []).length;
// ce que montre le panneau : la case noire du tableau (vide s'il n'est pas à l'écran), les mots de la piste, la place du bouton en parts de son trajet, le bord gauche de la couleur
const lu = page => page.evaluate(() => { const g = document.getElementById('gBot'), b = document.getElementById('ball'), t = document.getElementById('remB'), v = e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 0,
  px = k => parseFloat(b.style.getPropertyValue(k)) || 0, L = b.clientWidth - 68, m = b.querySelector('.mTx b'), G = document.getElementById('remG');
  return { note: g.classList.contains('note'), pres: g.classList.contains('pres'), noire: v(t) ? t.querySelector('.r1 i.c')?.textContent || '' : '', mots: m.textContent, x: +(px('--x') / L).toFixed(2), a: px('--a'), mot: v(G) ? G.textContent : '', L }; });
const partie = async (page, p = P[3]) => { await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page); await aller(page, P[0]); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/); await aller(page, p); };
const noteOn = page => expect(page.locator('#gBot')).toHaveClass(/\bnote\b/), noteOff = (page, t = 9000) => expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: t });
// ramener le bouton qui attend, de k parts du trajet (1 : jusqu'à sa place, loin du drapeau ; près du drapeau sa place est à .5)
const ramener = async (page, k, lache = true) => { const { L } = await lu(page); await glisser(page, -L * k, lache); };
// le tableau revient en 0,2 s quand le mot du geste s'en va : on attend sa case noire
const noire = (page, k, mot) => expect.poll(async () => (await lu(page)).noire, { message: mot }).toBe(k);
// le doigt est déjà posé : il emmène le bouton de k parts du trajet
const ramener0 = async (page, k) => { const { L } = await lu(page), [x, y] = await pointPanneau(page); await page.mouse.move(x - L * k, y, { steps: 6 }); };
const marquer = async page => { const { L } = await lu(page); await glisser(page, L + 10); await noteOn(page); };

for (const [l, h] of [[393, 852], [320, 568]]) test.describe(`${l} × ${h}`, () => {
  test.use({ viewport: { width: l, height: h } });

  test('loin du drapeau : le tableau reste, et le bouton ramené à sa place annule', async ({ page, journal }) => {
    await partie(page); await noire(page, '1'); await marquer(page);
    const a = await lu(page); expect(a.noire, 'le tableau reste, et passe au coup suivant').toBe('2'); expect(a.mots).toBe('Glisser pour annuler'); expect(a.x, 'le bouton attend au bout').toBe(1); expect(await balles(page)).toBe(1);
    await ramener(page, 1); await noteOff(page, 1000); await page.waitForTimeout(400);
    const d = await lu(page); expect(d.noire, 'le tableau revient en arrière').toBe('1'); expect(d.mots).toBe('Glisser pour marquer'); expect(d.x).toBe(0); expect(await balles(page), 'coup retiré').toBe(0);
    expect((await etatPartie(page, ID)).strokes[1], 'plus rien dans le compte').toBeFalsy();
    // ramené à moitié, ou poussé vers la droite : rien n'est annulé, il repart au bout ; puis on annule pour de bon
    await page.waitForTimeout(1000); // voulu : l'app ignore un coup marqué moins d'une seconde après un autre (addShot)
    await marquer(page); await ramener(page, .5); await page.waitForTimeout(450); const c = await lu(page); expect(c.x).toBe(1); expect(c.note).toBe(true); expect(await balles(page)).toBe(1);
    await glisser(page, 80); expect(await balles(page)).toBe(1); await ramener(page, 1); await noteOff(page, 1000); expect(await balles(page)).toBe(0); sansErreur(journal);
  });

  test('sans y toucher, la barre se vide en cinq secondes, le coup reste et la piste sert de nouveau à marquer', async ({ page, journal }) => {
    await partie(page); await marquer(page); const t = Date.now(), a = await lu(page); await page.waitForTimeout(1000); expect((await lu(page)).a, 'la couleur se vide vers le bouton').toBeGreaterThan(a.a + 15);
    await expect(page.locator('#ball .mCl')).toHaveText('Glisser pour annuler'); await noteOff(page); const s = Date.now() - t; expect(s).toBeGreaterThan(3500); expect(s).toBeLessThan(7000);
    await page.waitForTimeout(500); const b = await lu(page); expect(b.mots).toBe('Glisser pour marquer'); expect(b.x).toBe(0); expect(b.noire).toBe('2'); expect(await balles(page)).toBe(1);
    await aller(page, P[5]); await page.waitForTimeout(500); await marquer(page); expect(await balles(page)).toBe(2); sansErreur(journal);
  });

  test('le doigt qui tient le bouton arrête le compte à rebours', async ({ page, journal }) => {
    await partie(page); await marquer(page); await page.waitForTimeout(900); await ramener(page, 0, false); await page.screenshot({ path: enregistrerCapture(`45-barre-${l}.png`) }); await ramener0(page, .4);
    await page.waitForTimeout(6000); expect((await lu(page)).note, 'encore temps').toBe(true);
    await page.mouse.move(0, (await pointPanneau(page))[1], { steps: 6 }); await page.mouse.up(); await noteOff(page, 1000); expect(await balles(page)).toBe(0); sansErreur(journal);
  });

  test('près du drapeau : ramené au milieu il annule, emmené au drapeau il finit le trou, avec le mot du geste', async ({ page, journal }) => {
    await partie(page, [PIN[0] + 4, PIN[1] + 4]); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/); await page.waitForTimeout(500);
    await marquer(page); await noire(page, '2', 'le tableau revient dès que le bouton est au bout'); let e = await lu(page); expect(e.x).toBe(1); expect(e.mot).toBe('');
    await expect(page.locator('#ball .mRt')).toHaveCSS('opacity', '1'); await expect(page.locator('#ball .mFg')).toHaveCSS('opacity', '1'); await page.waitForTimeout(700); await page.screenshot({ path: enregistrerCapture(`45-pres-${l}.png`) });
    await ramener(page, .5, false); await page.waitForTimeout(100); expect((await lu(page)).mot).toBe('annuler'); await page.mouse.up(); await noteOff(page, 1000);
    await page.waitForTimeout(450); e = await lu(page); expect(e.x).toBe(.5); await noire(page, '1'); expect(await balles(page)).toBe(0);
    // une fois encore, et cette fois jusqu'au drapeau : le coup reste, le trou est fini
    await marquer(page); await ramener(page, .8, false); await page.waitForTimeout(100); expect((await lu(page)).mot).toBe('dans le trou'); await page.mouse.up(); await page.waitForTimeout(500);
    e = await lu(page); expect(e.x, 'lâché entre le milieu et le drapeau : il repart au bout').toBe(1); expect(await balles(page)).toBe(1);
    await ramener(page, 1); await expect(page.locator('#nextTee')).toBeVisible(); const G = await etatPartie(page, ID); expect(G.done?.[1]).toBeTruthy(); expect(G.strokes[1], 'le coup gardé, et la balle dans le trou').toBe(2);
    await expect(page.locator('#toastT')).toHaveText('Balle dans le trou'); await expect(page.locator('#toastB')).toHaveText('Annuler'); sansErreur(journal);
  });

  test('près du drapeau, on enchaîne ses putts : le doigt posé ailleurs que sur le bouton fait le geste d\'habitude', async ({ page, journal }) => {
    await partie(page, [PIN[0] + 4, PIN[1] + 4]); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/); await page.waitForTimeout(500);
    const [, y] = await pointPanneau(page), piste = await page.locator('#ball').boundingBox(), mil = piste.x + piste.width / 2, L = piste.width - 68;
    const tirer = async (dx, lache = true) => { await page.mouse.move(mil, y); await page.mouse.down(); await page.mouse.move(mil + dx, y, { steps: 8 }); if (lache) await page.mouse.up(); };
    await marquer(page); await tirer(0); await page.waitForTimeout(300); expect((await lu(page)).note, 'un simple toucher à côté ne change rien').toBe(true); expect(await balles(page)).toBe(1);
    await page.waitForTimeout(1000); // voulu : l'app ignore un second coup marqué moins d'une seconde après le premier (addShot)
    await tirer(L / 2 + 10); await page.waitForTimeout(500); expect(await balles(page), 'à droite : encore un coup').toBe(2); await noteOn(page);
    await tirer(-L / 4, false); await page.waitForTimeout(400); const e = await lu(page); expect(e.mot).toBe('dans le trou'); expect(e.x, 'le bouton a rejoint le doigt').toBeCloseTo(.25, 1); expect(e.note).toBe(false);
    await page.mouse.move(mil - L / 2 - 10, y, { steps: 5 }); await page.mouse.up(); await expect(page.locator('#nextTee')).toBeVisible(); expect((await etatPartie(page, ID)).strokes[1]).toBe(3); sansErreur(journal);
  });
});

test('téléphone verrouillé pendant le compte à rebours : le coup reste, la piste est libre au retour', async ({ page, journal }) => {
  await page.addInitScript(() => { let c = false; for (const k of ['hidden', 'visibilityState']) Object.defineProperty(document, k, { configurable: true, get: () => k === 'hidden' ? c : c ? 'hidden' : 'visible' }); window.__cacher = v => { c = v; document.dispatchEvent(new Event('visibilitychange')); }; });
  await partie(page); await marquer(page); await page.evaluate(() => __cacher(true)); await noteOff(page, 500); await page.evaluate(() => __cacher(false));
  const e = await lu(page); expect(e.x).toBe(0); expect(e.mots).toBe('Glisser pour marquer'); expect(await balles(page)).toBe(1); sansErreur(journal);
});

test('autre chose change le trou : on ne peut plus annuler, le coup reste', async ({ page, journal }) => {
  await partie(page); await marquer(page); await page.evaluate(() => document.getElementById('nextH').click()); await noteOff(page, 1000); expect(await balles(page), 'trou suivant').toBe(1);
  await page.evaluate(() => document.getElementById('prevH').click()); await page.waitForTimeout(600); await aller(page, P[5]); await marquer(page); await page.evaluate(() => { document.getElementById('pen').click(); document.getElementById('penOB').click(); });
  await noteOff(page, 1000); const n = await balles(page); await expect(page.locator('#toastB')).toHaveText('Annuler'); await page.locator('#toastB').click(); await page.waitForTimeout(300);
  expect(await balles(page), '« Annuler » d\'une pénalité ne retire que la pénalité').toBeLessThan(n); expect(await balles(page)).toBe(2); sansErreur(journal);
});

test('le bouton lâché au bout y va tout droit : il ne repasse pas par sa place', async ({ page, journal }) => {
  await partie(page); const { L } = await lu(page); await glisser(page, L * .9, false); await page.waitForTimeout(150);
  await page.evaluate(() => { const m = document.querySelector('#ball .mBo'), p = document.getElementById('ball'), t = performance.now(); window.__x = []; const f = () => { __x.push(m.getBoundingClientRect().left - p.getBoundingClientRect().left); if (performance.now() - t < 900) requestAnimationFrame(f); }; f(); });
  await page.mouse.up(); await noteOn(page); await page.waitForTimeout(900); expect(Math.min(...await page.evaluate(() => __x)), 'le plus à gauche où il soit passé').toBeGreaterThan(L * .85); sansErreur(journal);
});

test('un drop s\'annule de la même façon, et l\'app le redemande', async ({ page, journal }) => {
  await partie(page); await page.evaluate(() => { document.getElementById('pen').click(); document.getElementById('penHZ').click(); }); const n = await balles(page), mots = page.locator('#ball .mTx b');
  await expect(mots).toHaveText('Glisser pour dropper'); await aller(page, P[2]); await page.waitForTimeout(500); await marquer(page); await expect(mots).toHaveText('Glisser pour annuler'); expect(await balles(page)).toBe(n + 1);
  await ramener(page, 1); await noteOff(page, 1000); await expect(mots).toHaveText('Glisser pour dropper'); await expect(page.locator('#ball')).toHaveClass(/\bdrop\b/); expect(await balles(page)).toBe(n); expect((await etatPartie(page, ID)).drop).toBe(1); sansErreur(journal);
});

test('un coup choisi sur la carte : le compte à rebours s\'arrête, le coup reste', async ({ page, journal }) => {
  await partie(page); await marquer(page);
  await page.waitForTimeout(700); // la carte finit de se cadrer
  for (let y = 110; y < 620 && !await page.locator('#shotBar').isVisible(); y += 15) for (const x of [196, 176, 216]) { await page.mouse.click(x, y); if (await page.locator('#shotBar').isVisible()) break; }
  await expect(page.locator('#shotBar')).toBeVisible(); await noteOff(page, 300); expect(await balles(page)).toBe(1); sansErreur(journal);
});

test('membre : le coup annulé quitte aussi la partie enregistrée', async ({ page, journal }) => {
  const faux = await fauxSupabase(); const { user } = await faux.compte('annule164@test.invalid', { pseudo: 'Annule' }); await faux.brancher(page); await connecter(page, user);
  const enregistres = async () => (await faux.sql('select count(*)::int n from public.coups'))[0].n;
  await partie(page); await marquer(page); await noteOff(page); await expect.poll(enregistres, { timeout: 20_000 }).toBe(1);
  await aller(page, P[5]); await page.waitForTimeout(500); await marquer(page);
  await page.waitForTimeout(300); await ramener(page, .3, false); await expect.poll(enregistres, { message: 'le deuxième coup est parti', timeout: 20_000 }).toBe(2); // le doigt tient le bouton : le compte à rebours attend
  await page.mouse.up(); await page.waitForTimeout(450); await ramener(page, 1); await noteOff(page, 1000); await expect.poll(enregistres, { message: 'puis il est repris', timeout: 20_000 }).toBe(1); sansErreur(journal);
});

test('lecteurs d\'écran : « Annuler » est un bouton à part pendant cinq secondes, et le coup est annoncé', async ({ page, journal }) => {
  await partie(page); await marquer(page); const u = page.locator('#undoB'); await expect(u).toHaveAccessibleName('Annuler'); await expect(u).toBeVisible(); await expect(page.locator('#remDit')).toHaveText('1er coup noté');
  await u.evaluate(e => e.click()); await noteOff(page, 500); await expect(u).toBeHidden(); await expect(page.locator('#remDit')).toHaveText(''); expect(await balles(page)).toBe(0); sansErreur(journal);
});

// le mot de la piste sur une ligne, entre le bord et le bouton, dans les cinq langues
for (const [loc, mot] of [['fr-FR', 'Glisser pour annuler'], ['en-GB', 'Slide to undo'], ['de-DE', 'Wischen zum Widerrufen'], ['es-ES', 'Desliza para deshacer'], ['it-IT', 'Scorri per annullare']])
  for (const l of [320, 375]) test.describe(`${loc} ${l}`, () => {
    test.use({ locale: loc, viewport: { width: l, height: 667 } });
    test('« Glisser pour annuler » tient sur une ligne, à gauche du bouton', async ({ page, journal }) => {
      await partie(page); await marquer(page); await page.waitForTimeout(400);
      const m = await page.evaluate(() => { const p = document.getElementById('ball').getBoundingClientRect(), b = document.querySelector('#ball .mBo').getBoundingClientRect(); return ['.mTx b', '.mCl'].map(s => { const e = document.querySelector('#ball ' + s), r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(); return { t: e.textContent, lignes: Math.round(t.height / parseFloat(getComputedStyle(e).lineHeight)), g: t.left - p.left, d: b.left - t.right }; }); });
      for (const q of m) { expect(q.t).toBe(mot); expect.soft(q.lignes, q.t).toBe(1); expect.soft(q.g, 'à gauche').toBeGreaterThan(8); expect.soft(q.d, 'avant le bouton').toBeGreaterThan(4); }
      sansErreur(journal);
    });
  });

// Lot 132 : les gestes nouveaux des boutons d'iPhone. Quitter la partie (appui maintenu pour abandonner), une partie glissée puis effacée,
// un interrupteur des Réglages, et les quatre couleurs de départ entières sur le plus petit écran.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, donnees, menuPartie, rapide, CHEMIN, GOLFS } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);
const partie = page => page.evaluate(k => localStorage.getItem(k), `${GOLFS.phare.cle}.partie.v1`);

test('quitter la partie : un toucher ne l\'abandonne pas, un appui maintenu oui, « Reprendre plus tard » la garde', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  const ab = page.locator('#sxAb'), tenir = async ms => { await page.waitForTimeout(600); const b = await ab.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
  await menuPartie(page, 'exit'); await expect(ab).toBeVisible();
  await tenir(200); await page.waitForTimeout(1500);
  await expect(ab).toBeVisible(); expect(await partie(page), 'la partie est encore là').not.toBeNull();
  await page.locator('#sxRet').click(); await expect(page.locator('#sortie')).toBeHidden(); await expect(page.locator('#ball')).toBeVisible();
  await menuPartie(page, 'exit'); await expect(page.locator('#sxMenu')).toHaveText('Reprendre plus tard'); await page.locator('#sxMenu').click();
  await expect(page.locator('#pickList').getByRole('button', { name: 'Reprendre la partie' })).toBeVisible();
  await page.locator('#pickList').getByRole('button', { name: 'Reprendre la partie' }).click(); await expect(page.locator('#ball')).toBeVisible({ timeout: 60_000 });
  await menuPartie(page, 'exit'); await expect(ab).toBeVisible(); await tenir(1500);
  await expect.poll(() => partie(page), { message: 'partie abandonnée' }).toBeNull();
  sansErreur(journal);
});

test('statistiques : une partie se glisse, « Annuler » la garde, « Supprimer » l\'efface de la base', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('glisse@test.invalid', { pseudo: 'Glisse' }), sc = donnees('phare').holes.map(h => h.par);
  await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, 'phare', 'white', 1, now() - interval '3 hours', now(), $3, 18, $4)`, [randomUUID(), moi, sc.reduce((a, b) => a + b, 0), sc]);
  const reste = async () => (await faux.sql('select count(*)::int n from public.parties'))[0].n;
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN);
  await page.locator('#pickList').getByRole('button', { name: 'Statistiques' }).click();
  await page.locator('#pickMb .mbSt[data-v="pa"]').click(); // le sujet « Parties » s'ouvre sur le fil
  const l = page.locator('#pickMb .mbGl').first(); await l.scrollIntoViewIfNeeded();
  const glisser = async () => { const r = await l.boundingBox(), y = r.y + r.height / 2; await page.mouse.move(r.x + r.width - 60, y); await page.mouse.down(); await page.mouse.move(r.x + r.width - 170, y, { steps: 6 }); await page.mouse.up(); };
  await glisser(); await l.locator('.mbEf').click(); await page.locator('#cfmNo').click(); await expect(page.locator('#cfm')).toBeHidden();
  expect(await reste(), 'gardée').toBe(1);
  if (!await l.locator('.mbEf').isVisible() || await l.locator('.mbP').evaluate(n => getComputedStyle(n).transform === 'none')) await glisser();
  await l.locator('.mbEf').click(); await page.locator('#cfmYes, #cfmOk').first().click();
  await expect.poll(reste, { message: 'effacée' }).toBe(0); await expect(page.locator('#pickMb .mbGl')).toHaveCount(0);
  sansErreur(journal);
});

test('réglages : l\'interrupteur change, puis revient', async ({ page, journal }) => {
  await page.goto(CHEMIN); await page.locator('#pick .acctBtn').first().click(); await page.locator('#accAff').click();
  const s = page.locator('#acc .accSw[data-q="dec"]'), avant = await s.getAttribute('aria-checked');
  await s.click(); await expect(s).not.toHaveAttribute('aria-checked', avant); await s.click(); await expect(s).toHaveAttribute('aria-checked', avant);
  sansErreur(journal);
});

test('repérage : la ligne des trous et la carte avancent ensemble, du premier au dernier trou', async ({ page, journal, browserName }) => {
  test.skip(browserName !== 'chromium', 'les doigts simulés n\'existent que dans Chromium');
  await ouvrirParcours(page, 'phare'); await page.locator('#explore').click();
  await page.locator('#rpTab .rpCol').nth(13).click(); await expect(page.locator('#rpHole')).toBeVisible();
  const au = page.locator('#rpStrip button.on'), li = page.locator('#rpStrip .li');
  const centre = async n => { await expect(page.locator('#rpTag')).toContainText(new RegExp(`Trou ${n}(?!\\d)`, 'i')); await expect(au).toHaveText(String(n));
    await expect.poll(async () => { const b = await au.boundingBox(), l = await li.boundingBox(); return Math.abs(b.x + b.width / 2 - l.x - l.width / 2); }, { message: `${n} au centre` }).toBeLessThan(2); };
  await centre(14);
  await page.locator('#rpStrip button[data-n="15"]').click(); await centre(15);
  for (const n of [3, 18, 1]) { await li.evaluate((l, n) => { l.dispatchEvent(new Event('wheel')); l.scrollTo({ left: (n - 1) * 54, behavior: 'instant' }); }, n); await centre(n); }
  // la carte glissée du doigt vers la gauche : trou suivant, la ligne suit
  const c = await page.context().newCDPSession(page), t = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 300 }] });
  await t('touchStart', 300); for (const x of [260, 200, 140, 90]) await t('touchMove', x); await t('touchEnd'); await centre(2);
  // la ligne poussée du doigt : elle s'arrête sur un trou, jamais entre deux
  const l = await li.boundingBox(), u = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: l.y + 30 }] });
  await u('touchStart', 300); for (let x = 290; x >= 130; x -= 10) await u('touchMove', x); await u('touchEnd');
  await expect.poll(async () => +(await au.innerText()), { message: 'la ligne a avancé' }).toBeGreaterThan(2); await page.waitForTimeout(900); await centre(+(await au.innerText()));
  sansErreur(journal);
});

for (const lg of ['es-ES', 'de-DE', 'it-IT']) test.describe(lg, () => {
  test.use({ locale: lg });
  test('320 points : les quatre couleurs de départ sont entières', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 667 }); await ouvrirParcours(page, 'phare');
    const c = page.locator('#mTab [data-tee]'), cadre = await page.locator('#mTab .iSegD').last().boundingBox(); await expect(c).toHaveCount(4);
    for (let i = 0; i < 4; i++) { const b = await c.nth(i).boundingBox(); expect(b.x).toBeGreaterThanOrEqual(cadre.x - 1); expect(b.x + b.width).toBeLessThanOrEqual(cadre.x + cadre.width + 1); expect(await c.nth(i).evaluate(n => n.scrollWidth - n.clientWidth), 'mot coupé').toBeLessThanOrEqual(1); }
  });
});

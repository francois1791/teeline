// Lot 155, suite (25 décembre) : les défauts retenus par francois (« Tout en A »).
import { test, expect, rapide, CHEMIN, menuPartie, ouvrirParcours, demarrerPartie, sansErreur } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
const SORTIE = process.env.TEE_PHOTOS, photo = (page, n) => SORTIE ? page.screenshot({ path: `${SORTIE}/${n}.png` }) : null, ENCRE = 'rgb(43, 42, 38)';
test.use({ ...rapide, viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 });
test('connexion : liens de 44 points ; un mauvais code ne demande un nouveau code que si « Renvoyer » est prêt', async ({ page }) => {
  const faux = await fauxSupabase(); await faux.brancher(page); await page.clock.install(); await page.goto(CHEMIN);
  await page.locator('.acctBtn').first().click(); await page.locator('#accIn').click(); await page.locator('#accMl').click(); await page.locator('#accMail').fill('lea@test.invalid'); await page.locator('#accSend').click();
  await expect(page.locator('#accTl')).toHaveText('Code envoyé'); await page.locator('#accCode').fill('000000'); await expect(page.locator('.accMsg')).toHaveText('Code incorrect ou expiré.');
  for (const s of ['#accBack', '#accRe']) expect((await page.locator(s).boundingBox()).height, s).toBeGreaterThanOrEqual(44); await photo(page, '36-code');
  await page.clock.fastForward(61000); await expect(page.locator('#accRe')).toHaveText('Renvoyer le code'); await page.locator('#accCode').fill('000001'); await expect(page.locator('.accMsg')).toHaveText('Code incorrect ou expiré. Redemande un code.');
});
test('la nuit en encre, les mètres du Repérage en encre, aucun voile, aucune apostrophe droite', async ({ page, journal }) => {
  await page.clock.install({ time: new Date('2026-12-25T15:20:00Z') }); await page.goto(CHEMIN); await page.waitForTimeout(500);
  const droites = () => page.evaluate(() => { const L = [], w = document.createTreeWalker(document.body, 5); for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.parentNode.closest?.('script,style')) continue;
    for (const s of n.nodeType === 3 ? [n.nodeValue] : ['aria-label', 'title', 'placeholder', 'alt'].map(a => n.getAttribute(a) || '')) if (/\p{L}'(\p{L}| \p{Lu})/u.test(s)) L.push(s.trim().slice(0, 80)); } return L; });
  expect.soft(await droites(), 'accueil').toEqual([]);
  expect.soft(await page.evaluate(() => [...document.querySelectorAll('button,a,input')].filter(e => getComputedStyle(e).webkitTapHighlightColor !== 'rgba(0, 0, 0, 0)').length), 'voile').toBe(0);
  await ouvrirParcours(page, 'imperatrice'); expect.soft(await droites(), 'départ').toEqual([]); await demarrerPartie(page); await page.clock.runFor(1500);
  await menuPartie(page, 'carte'); await page.clock.runFor(800); await expect(page.locator('#wxN')).toBeVisible();
  const n = page.locator('#wxN'); console.log('nuit', await n.evaluate(e => [e.className, e.textContent, e.offsetHeight, getComputedStyle(e).color, getComputedStyle(e, '::before').backgroundColor])); await photo(page, '36-nuit');
  expect.soft(await n.evaluate(e => getComputedStyle(e).color)).toBe(ENCRE); expect.soft(await droites(), 'partie').toEqual([]); sansErreur(journal);
});
for (const l of ['fr', 'de']) test(`Repérage à 320 points (${l}) : mètres en encre`, async ({ page }) => {
  await page.addInitScript(l => localStorage.setItem('tee.langue', l), l); await ouvrirParcours(page, 'phare'); await page.locator('#explore').click(); await page.waitForTimeout(1200);
  expect(await page.locator('#rpTab .rpCol [data-m]').first().evaluate(e => getComputedStyle(e).color)).toBe(ENCRE); await photo(page, '36-reperage-' + l);
});
test('VoiceOver : la croix de l\'Édition et la flèche de « Mes relevés »', async ({ page }) => {
  const faux = await fauxSupabase(), { id, user } = await faux.compte('k156@test.invalid', { pseudo: 'Sam' }); await faux.sql('update public.profils set contributeur = true, vip_depuis = now() where id = $1', [id]);
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN); await page.locator('#vALater').click(); await page.locator('.acctBtn').first().click(); await page.locator('#accMoi').click(); await page.locator('#accVR').click();
  await expect(page.locator('#vMX')).toHaveAttribute('aria-label', 'Retour'); await page.locator('#vMX').click();
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page); const b = page.locator('#bOpt'); await expect(b).toHaveAttribute('aria-label', 'Menu de la partie');
  await menuPartie(page, 'edit'); await expect(page.locator('body')).toHaveClass(/vipEd/); await expect(b).toHaveAttribute('aria-label', 'Fermer');
  await b.click(); await expect(page.locator('body')).not.toHaveClass(/vipEd/); await expect(b).toHaveAttribute('aria-label', 'Menu de la partie');
});
test('téléphone : les golfs dont le nom porte une apostrophe gardent leur icône', async ({ page }) => {
  await page.goto(CHEMIN); await page.locator('.hLi button', { hasText: 'Parcours' }).first().click(); await page.waitForTimeout(1200);
  const ch = page.locator('.home input').first(), vides = [];
  for (const g of ['Ilbarritz', 'Arcangues', 'Hossegor', 'Arcachon', 'Montauban', 'Hardelot', 'Aix', 'El Rey', 'Royal St George', "St. George's", 'Royal St David', 'Ozoir', 'Medici', 'Donnery', "St George's Hill"]) {
    await ch.fill(g); await page.waitForTimeout(150); const t = await page.locator('.home .hRow:visible').evaluateAll(L => L.map(e => [e.textContent.trim().slice(0, 40), e.querySelector('.hTel')?.dataset.tel || '']));
    console.log(g, JSON.stringify(t)); if (!t.length || t.some(x => /[’']/.test(x[0]) && !x[1])) vides.push(g);
  }
  expect(vides).toEqual([]);
});

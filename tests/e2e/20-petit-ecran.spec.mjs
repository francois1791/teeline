// Lot 128 (23 décembre) : le plus petit iPhone (320 points : le premier SE, ou un SE récent avec l'affichage agrandi), et les yards du Repérage.
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, demarrerPartie, donnees, versLatLon, marche, drapeau, gps, coup, menuPartie, sansBulleAuto, rapide } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
const petit = { viewport: { width: 320, height: 568 } };

test.describe('à 320 points de large', () => {
  test.use(petit);
  test('liste des parcours : les noms des golfs de la première région se lisent en entier', async ({ page, journal }) => {
    await ouvrirAccueil(page);
    await page.locator('#pickList [data-act="all"]').click();
    await page.locator('#pickAll .hPy').filter({ hasText: 'France' }).click();
    await page.locator('#pickAll .hRe').first().click();
    const noms = page.locator('#pickAll .hGf .hN > b'); await expect(noms.first()).toBeVisible();
    const coupes = await noms.evaluateAll(l => l.slice(0, 5).filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent));
    expect(coupes, 'noms coupés').toEqual([]);
    sansErreur(journal);
  });
  test('menu de la partie : le dernier carré se touche, on peut quitter la partie', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
    await menuPartie(page, 'exit');
    await expect(page.locator('#sortie').getByRole('button', { name: 'Retour à la partie' })).toBeVisible();
    sansErreur(journal);
  });
  test('Repérage d\'un trou : la croix est entière dans l\'écran', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await page.locator('#explore').click();
    await page.locator('#rpTab .rpCol').nth(13).click(); await expect(page.locator('#rpHole')).toBeVisible();
    const b = await page.locator('#rpX').boundingBox(); expect(b.x + b.width).toBeLessThanOrEqual(320);
    sansErreur(journal);
  });
});

test('yards : le tableau et la longueur du Repérage sont convertis (1 yard = 0,9144 m)', async ({ page, journal }) => {
  await page.addInitScript(() => localStorage.setItem('tee.unite', 'yd'));
  await ouvrirParcours(page, 'phare');
  const c = await page.evaluate(() => document.querySelector('#mTab').textContent.includes('Blancs') ? 'white' : 'yellow');
  await page.locator('#explore').click();
  const vrai = Math.round(donnees('phare').holes.find(h => h.n === 4).dist[c] / .9144), col = page.locator('#rpTab .rpCol').nth(3);
  await expect(col.locator('[data-m]')).toHaveText(String(vrai));
  await expect(page.locator('#rpTab .rpU').first()).toHaveText('yd');
  await col.click();
  await expect(page.locator('#rpBig')).toHaveAttribute('aria-label', new RegExp(`${vrai} yards`));
  sansErreur(journal);
});

test('Édition : la bulle d\'aide du panneau ne couvre pas le drapeau à placer', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id, user } = await faux.compte('vip@test.invalid', { pseudo: 'Vip' });
  await faux.sql('update public.profils set contributeur = true, vip_depuis = now() where id = $1', [id]);
  await faux.brancher(page); await connecter(page, user);
  await gps(page, versLatLon('phare', marche('phare', 1, 5)[2]));
  await ouvrirParcours(page, 'phare'); await page.locator('#vALater').click(); await demarrerPartie(page); // l'annonce « vous êtes contributeur »
  await expect(page.locator('#aideB')).toBeVisible();
  await menuPartie(page, 'edit'); await expect(page.locator('#vGo')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.locator('#aideB')).toBeHidden();
  sansErreur(journal);
});

test('mètres ou yards changés pendant une partie : la distance suit tout de suite, la partie reste', async ({ page, journal }) => {
  const id = 'phare', p = marche(id, 1, 4)[1];
  await ouvrirParcours(page, id); await gps(page, versLatLon(id, p)); await demarrerPartie(page); await coup(page);
  const lire = async mot => { await expect(page.locator('#remV')).toHaveAttribute('aria-label', new RegExp(`\\d+ ${mot}`)); return +(await page.locator('#remV').getAttribute('aria-label')).match(/\d+/)[0]; };
  const m = await lire('mètres'); await page.evaluate(() => window.TeeU.set('yd')); const yd = await lire('yards');
  expect(Math.abs(yd - m / .9144)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.TeeU.set('m')); expect(await lire('mètres')).toBe(m);
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.endsWith('.partie.v1')).length)).toBe(1);
  sansErreur(journal);
});

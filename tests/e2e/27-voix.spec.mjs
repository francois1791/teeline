// VoiceOver (la voix de l'iPhone) et le clavier : on n'atteint que ce qui est à l'écran, jamais les boutons de l'écran caché dessous.
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, demarrerPartie, etatPartie, gps, versLatLon, marche, rapide } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'imperatrice';
const parcourus = async (page, n = 12) => { const vus = []; for (let i = 0; i < n; i++) { await page.keyboard.press('Tab'); vus.push(await page.evaluate(() => document.activeElement.id)); } return vus; };

test('accueil : ni « Retour », ni « Repérage », ni « Départ » du parcours caché dessous', async ({ page, journal }) => {
  await ouvrirAccueil(page); await page.waitForTimeout(700);
  expect((await parcourus(page)).filter(i => ['chg', 'explore', 'start'].includes(i))).toEqual([]);
  await ouvrirParcours(page, ID); await expect(page.locator('#start')).toBeVisible(); // le parcours ouvert, ils reviennent
  await expect(page.locator('#explore')).toBeVisible();
  await page.locator('#chg').click(); await expect(page.locator('#pick')).toBeVisible(); await page.waitForTimeout(900);
  expect((await parcourus(page)).filter(i => ['chg', 'explore', 'start'].includes(i))).toEqual([]);
  sansErreur(journal);
});

test('la question « Abandonner » : la voix est dedans, Échap la ferme sans rien perdre', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await demarrerPartie(page);
  await gps(page, versLatLon(ID, marche(ID, 1, 4)[1])); await page.waitForTimeout(500);
  await page.locator('#ball').focus(); await page.keyboard.press('Enter'); // le coup se note aussi sans glisser
  await expect.poll(async () => (await etatPartie(page, ID)).shots[1]?.length).toBe(1);
  await page.evaluate(() => window.teeConfirme('Abandonner la partie ?', 'Essai', 'Abandonner', () => { window.__perdu = true; }));
  await expect(page.getByRole('dialog', { name: 'Abandonner la partie ?' })).toBeVisible();
  expect(await page.evaluate(() => document.getElementById('cfm').contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape'); await expect(page.locator('#cfm')).toBeHidden();
  await expect(page.locator('body')).toHaveClass(/\bgame\b/); expect(await page.evaluate(() => window.__perdu)).toBeUndefined();
  sansErreur(journal);
});

test('chaque feuille qui couvre l\'écran le dit (aria-modal) et porte un nom', async ({ page }) => {
  await ouvrirAccueil(page);
  const sans = await page.evaluate(() => ['sheet', 'penDlg', 'sortie', 'stySh', 'srcSh', 'cfm', 'acc'].filter(i => { const e = document.getElementById(i), d = e.matches('[role=dialog]') ? e : e.querySelector('[role=dialog]'); return !d || d.getAttribute('aria-modal') !== 'true' || !document.getElementById(d.getAttribute('aria-labelledby')); }));
  expect(sans).toEqual([]);
});

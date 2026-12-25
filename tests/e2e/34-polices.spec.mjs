// Lot 153 : l'écriture « Carte gravée ». Newsreader reste là sans réseau, et ses gros chiffres ne sont pas coupés.
import { test, expect, rapide, CHEMIN, ouvrirParcours } from '../outils/aide.mjs';
test.use({ ...rapide, serviceWorkers: 'allow' });
const chargees = page => page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')); });
test('bêta sans réseau : les titres gardent leur écriture', async ({ page, context }) => {
  test.skip(test.info().project.name === 'webkit', 'mode avion testé avec Chromium, comme e2e/07 : le Safari d\'essai ne sait pas recharger une page réseau coupé');
  await page.goto(CHEMIN); await page.waitForFunction(() => navigator.serviceWorker.controller); await page.reload(); await page.waitForTimeout(1200);
  await context.setOffline(true); await page.reload(); await expect(page.locator('#pickList .hL').first()).toBeVisible();
  expect(await chargees(page)).toEqual(expect.arrayContaining(['Newsreader', 'IBM Plex Sans Condensed', 'IBM Plex Mono']));
});
test('Repérage : le grand chiffre est dans sa case, chiffres tous de même largeur', async ({ page }) => {
  await ouvrirParcours(page, 'phare'); await page.getByRole('button', { name: 'Repérage', exact: true }).first().click(); await page.waitForTimeout(1500);
  await page.locator('#rpTab .rpCol[data-n="4"]').click(); await expect(page.locator('#rpBig')).toBeVisible(); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const g = document.createElement('canvas').getContext('2d'); g.font = '500 104px Newsreader'; const m = [...'0123456789'].map(c => g.measureText(c));
    const d = document.querySelector('#rpBig .dv').getBoundingClientRect(); return { l: new Set(m.map(x => Math.round(x.width))).size, haut: Math.max(...m.map(x => x.actualBoundingBoxAscent)), bas: Math.max(...m.map(x => x.actualBoundingBoxDescent)), a: m[0].fontBoundingBoxAscent, d: m[0].fontBoundingBoxDescent, case: d.height }; });
  console.log(r); expect(r.l).toBe(1); // la ligne fait 0,82 em : le dessin du chiffre doit y tenir, en haut comme en bas
  const marge = (r.case - (r.a + r.d)) / 2; expect(marge + r.a - r.haut).toBeGreaterThanOrEqual(0); expect(marge + r.d - r.bas).toBeGreaterThanOrEqual(0);
});

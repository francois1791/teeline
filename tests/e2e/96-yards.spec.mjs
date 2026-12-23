import { test, ouvrirParcours, rapide } from '../outils/aide.mjs';
test.use(rapide);
test('yards en reperage', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tee.unite', 'yd'));
  await ouvrirParcours(page, 'phare'); await page.locator('#explore').click(); await page.waitForTimeout(1500);
  console.log('§', (await page.locator('#rpTab').innerText()).replace(/\s+/g, ' '));
  await page.locator('#rpTab .rpCol').nth(3).click(); await page.waitForTimeout(1500);
  console.log('§', (await page.locator('#rpHole').innerText()).replace(/\s+/g, ' '), await page.locator('#rpBig').getAttribute('aria-label'), (await page.locator('#rpBig').innerHTML()).slice(-120));
  await page.locator('#rpHole').screenshot({ path: '/tmp/yd.png' });
});

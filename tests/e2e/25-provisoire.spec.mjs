import { test, ouvrirAccueil, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, rapide } from '../outils/aide.mjs';
test.use(rapide); const pts = marche('phare', 1, 5);
for (const acc of [0, 1]) test(acc ? 'par accueil' : 'direct', async ({ page }) => {
  await page.addInitScript(() => { const g = navigator.geolocation, w = g.watchPosition.bind(g); window.__pts = []; g.watchPosition = (ok, ko, o) => w(p => { window.__pts.push([Math.round(performance.now()), p.coords.latitude.toFixed(5), p.coords.longitude.toFixed(5)]); ok(p); }, ko, o); });
  if (acc) await ouvrirAccueil(page); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  process.env.TEE_GPS = 'continu'; const v = versLatLon('phare', pts[1]); await gps(page, v); await page.waitForTimeout(4000);
  const brut = await page.evaluate(() => new Promise(r => navigator.geolocation.getCurrentPosition(p => r([p.coords.latitude.toFixed(5), p.coords.longitude.toFixed(5)]), e => r(e.message), { maximumAge: 0, timeout: 4000 })));
  console.log('§', acc ? 'accueil' : 'direct', '| voulu', v.latitude.toFixed(5), v.longitude.toFixed(5), '| navigateur', JSON.stringify(brut), '| suivi', JSON.stringify(await page.evaluate(() => window.__pts.slice(-4))), await page.evaluate(() => window.__pts.length), '|', await page.locator('#remS').innerText());
});

// sonde passagère : le navigateur d'essai suit-il encore le GPS simulé après un rechargement ? (page nue, sans l'app)
import { test } from '../outils/aide.mjs';
test('sonde GPS simulé', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']); const place = (lat, lon) => context.setGeolocation({ latitude: lat, longitude: lon, accuracy: 4 });
  const suivre = () => page.evaluate(() => { window.vus = []; navigator.geolocation.watchPosition(p => window.vus.push([p.coords.latitude, Math.round((Date.now() - p.timestamp) / 100) / 10]), e => window.vus.push('erreur ' + e.code), { enableHighAccuracy: true, maximumAge: 2000 }); });
  const lire = async quoi => console.log('SONDE', quoi, JSON.stringify(await page.evaluate(() => window.vus)));
  await place(43.1, -1.5); await page.goto('/credits.html'); await suivre(); await page.waitForTimeout(800); await place(43.2, -1.5); await page.waitForTimeout(800); await place(43.3, -1.5); await page.waitForTimeout(800); await lire('première page');
  await page.reload(); await suivre(); await page.waitForTimeout(800); await place(43.4, -1.5); await page.waitForTimeout(800); await place(43.5, -1.5); await page.waitForTimeout(800); await lire('après un rechargement');
  await page.goto('/confidentialite.html').catch(() => {}); await suivre(); await page.waitForTimeout(800); await place(43.6, -1.5); await page.waitForTimeout(800); await place(43.7, -1.5); await page.waitForTimeout(800); await lire('après un changement de page');
});

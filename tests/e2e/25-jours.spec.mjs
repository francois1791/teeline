// L'app laissée ouverte plusieurs jours (l'iPhone la garde endormie) : l'heure avance d'un coup de 26 heures, puis l'app se réveille.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, coup, etatPartie, rapide, CHEMIN } from '../outils/aide.mjs';
test.use(rapide); const pts = marche('phare', 1, 5), J = 26 * 3600e3;
const cache = (p, h) => p.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, h);
const dormir = async (p, ms) => { await cache(p, true); await p.clock.fastForward(ms); await cache(p, false); await p.waitForTimeout(1500); };
// l'heure de la page avance d'un coup, pas celle du GPS simulé : chaque point reçoit l'heure de la page, comme sur un vrai téléphone (l'app écarte un point d'avant son réveil)
const gpsALheure = page => page.addInitScript(() => { const G = Geolocation.prototype, w = G.watchPosition, u = G.getCurrentPosition, h = ok => p => ok({ coords: p.coords, timestamp: Date.now() });
  G.watchPosition = function (ok, ko, o) { return w.call(this, h(ok), ko, o); }; G.getCurrentPosition = function (ok, ko, o) { return u.call(this, h(ok), ko, o); }; });
test('partie sans compte laissée ouverte 26 heures : elle continue, aucun coup perdu', async ({ page, journal }) => {
  await gpsALheure(page); await page.clock.install(); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', pts[1])); await coup(page); await dormir(page, J);
  await expect(page.locator('body')).toHaveClass(/\bgame\b/); await expect(page.locator('#remS')).toHaveText('au drapeau');
  await gps(page, versLatLon('phare', pts[2])); await page.waitForTimeout(800); await coup(page);
  expect((await etatPartie(page, 'phare')).shots[1].length).toBe(2); sansErreur(journal);
});
test('accueil laissé ouvert 26 heures : « Reprendre » part avec la partie sans compte, après 24 heures', async ({ page, journal }) => {
  await page.clock.install(); await ouvrirParcours(page, 'phare'); await demarrerPartie(page); await gps(page, versLatLon('phare', pts[1])); await coup(page);
  await page.goto('about:blank'); await page.goto(CHEMIN); const un = page.locator('#pickList .hL').first();
  await expect(un).toHaveAttribute('aria-label', /Reprendre la partie/); await page.waitForTimeout(800);
  await dormir(page, J); await expect(un).toHaveText('Parcours'); await un.click(); await expect(page.locator('#pickAll')).toBeVisible(); sansErreur(journal);
});

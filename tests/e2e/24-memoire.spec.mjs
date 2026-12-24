// La mémoire du téléphone (localStorage) refusée, pleine, abîmée, ou partagée par deux fenêtres de Tee Line.
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, coup, etatPartie, reprendre, rapide, CHEMIN } from '../outils/aide.mjs';
test.use(rapide);
const pts = marche('phare', 1, 5);
// Moteur de Safari d'essai : après l'accueil, un point GPS inventé met jusqu'à 7 secondes à arriver (vérifié sur les points bruts). On attend donc qu'il soit là.
const surLeTrou = page => expect(async () => { const p = versLatLon('phare', pts[1]); await gps(page, { ...p, latitude: p.latitude + Math.random() * 2e-7 }); await expect(page.locator('#remS')).toHaveText('au drapeau', { timeout: 1500 }); }).toPass({ timeout: 30_000 });

// Deux fenêtres partagent la même mémoire : avant le lot 139, la première écrivait son ancienne partie par-dessus la plus récente.
const deux = async (page, context) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', pts[1])); await coup(page);
  const b = await context.newPage(); await b.goto(`${CHEMIN}?golf=phare`); await reprendre(b);
  return b;
};
test('deux fenêtres sur la même partie : aucun coup perdu, les deux montrent la même', async ({ page, context, journal }) => {
  const b = await deux(page, context);
  await gps(b, versLatLon('phare', pts[2])); await coup(b);
  await page.bringToFront(); await expect(page.locator('#sVal'), 'la première fenêtre suit').toHaveText('2');
  await gps(page, versLatLon('phare', pts[3])); await coup(page);
  expect((await etatPartie(page, 'phare')).shots[1].length).toBe(3);
  await b.bringToFront(); await expect(b.locator('#sVal')).toHaveText('3');
  sansErreur(journal);
});
test('partie abandonnée dans une fenêtre : l\'autre revient à l\'écran de départ et ne la fait pas renaître', async ({ page, context, journal }) => {
  const b = await deux(page, context);
  await b.evaluate(() => document.getElementById('bNew').click());
  const oui = b.locator('#cfmOk'); await oui.click();
  await expect.poll(() => etatPartie(b, 'phare')).toBeNull();
  await page.bringToFront(); await expect(page.locator('body')).toHaveClass(/\bmenu\b/); await expect(page.locator('#start')).toBeVisible();
  await page.waitForTimeout(500); expect(await etatPartie(page, 'phare')).toBeNull();
  sansErreur(journal);
});

test('mémoire refusée (« Bloquer tous les cookies ») : on ouvre un golf et on joue, sans erreur', async ({ page, journal }) => {
  await page.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('refusé', 'SecurityError'); } }); });
  await ouvrirAccueil(page); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await surLeTrou(page); await coup(page); await expect(page.locator('#sVal')).toHaveText('1');
  sansErreur(journal);
});
test('mémoire abîmée : le golf s\'ouvre et la partie se joue quand même', async ({ page, journal }) => {
  await page.addInitScript(() => { if (sessionStorage.getItem('fait')) return; sessionStorage.setItem('fait', '1');
    for (const k of ['tee.profil', 'tee.sac', 'tee.envoi.v1', 'tee.effacees', 'tee.invite.finies', 'tee.carte', 'tee.unite', 'tee.favoris', 'tee.joues', 'tee.aideCoup', 'tee.surch.phare', 'golf.parcours', 'golfPhare.partie.v1', 'golfPhare.nb', 'golfPhare.tee']) localStorage.setItem(k, '{}'); });
  await ouvrirAccueil(page); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await surLeTrou(page); await coup(page); expect((await etatPartie(page, 'phare')).shots[1].length).toBe(1);
  sansErreur(journal);
});

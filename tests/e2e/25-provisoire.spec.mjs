import { test, expect, ouvrirAccueil, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, coup, etatPartie, rapide } from '../outils/aide.mjs';
test.use(rapide); const pts = marche('phare', 1, 5);
for (const [nom, acc, abime, deux] of [['sain accueil un point', 1, 0, 0], ['sain accueil deux points', 1, 0, 1], ['abimé accueil deux points', 1, 1, 1], ['abimé direct un point', 0, 1, 0]]) test(nom, async ({ page, journal }) => {
  if (abime) await page.addInitScript(() => { if (sessionStorage.getItem('fait')) return; sessionStorage.setItem('fait', '1'); for (const k of ['tee.profil', 'tee.surch.phare', 'golfPhare.partie.v1', 'golfPhare.tee', 'tee.aideCoup']) localStorage.setItem(k, '{}'); });
  if (acc) await ouvrirAccueil(page); await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', pts[1])); if (deux) { await page.waitForTimeout(600); const p = versLatLon('phare', pts[1]); await gps(page, { ...p, latitude: p.latitude + 2e-7 }); }
  const avant = await page.locator('#remV').getAttribute('aria-label'), dessous = await page.locator('#remS').innerText();
  await coup(page); const g = await etatPartie(page, 'phare');
  console.log('§', nom, '|', avant, '|', dessous, '|', JSON.stringify(g?.shots), '|', await page.locator('#toastT').innerText().catch(() => ''), '|', journal.erreurs.join());
});

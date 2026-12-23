// Test « singe » : des centaines de gestes au hasard, touchers, appuis longs et glissés (toujours la même suite, pour pouvoir rejouer un bug),
// sur l'accueil, l'écran de départ et la partie. Aucune erreur JavaScript, et la partie reste cohérente.
import { test, expect, ouvrirParcours, demarrerPartie, glisser, rapide, gps, versLatLon, marche, etatPartie, CHEMIN } from '../outils/aide.mjs';

test.use(rapide);

function hasard(graine) { let s = graine >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296); }

async function retourPartie(page) {
  for (let essai = 0; essai < 3; essai++) {
    await page.waitForTimeout(1500); // un geste a pu lancer un changement de page (fondu) : on le laisse finir
    await page.evaluate(() => sessionStorage.clear()).catch(() => {});
    try { await page.goto(`${CHEMIN}?golf=phare`); } catch (e) { continue; }
    await page.waitForFunction(() => /\b(menu|game|explore)\b/.test(document.body?.className) && !document.querySelector('#load:not([hidden])'), null, { timeout: 60_000 });
    if (await page.locator('body').getAttribute('class') === 'game') return;
    if (await page.locator('#resume').isVisible()) { await page.locator('#resume').click(); return; }
    if (await page.locator('#start').isVisible()) { await page.locator('#start').click(); return; }
  }
}

test('300 gestes au hasard (touchers, appuis longs, glissés, coups marqués) en partie et dans les menus : aucune erreur, partie cohérente', async ({ page, journal }) => {
  test.setTimeout(480_000);
  const r = hasard(20261219);
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const pts = marche('phare', 1, 6);
  const vp = page.viewportSize();
  for (let i = 0; i < 300; i++) {
    if (i % 25 === 0) await gps(page, versLatLon('phare', pts[Math.floor(r() * pts.length)]));
    const x = Math.floor(r() * vp.width), y = Math.floor(r() * vp.height);
    const geste = r();
    if (geste < 0.05) { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up(); } // appui long
    else if (geste < 0.12) { if (await page.locator('#ball .mBo').isVisible()) await glisser(page, (r() < 0.8 ? 1 : -1) * (150 + Math.floor(r() * 200))).catch(() => page.mouse.up()); } // le bouton du panneau : jusqu'au bout il marque un coup, lâché avant il revient
    else if (geste < 0.22) { // glissé, surtout vers la gauche : sur l'accueil, il découvre la sortie de la partie en cours
      const dx = (r() < 0.7 ? -1 : 1) * (40 + Math.floor(r() * 160)), dy = Math.floor((r() - 0.5) * 30);
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 5 }); await page.mouse.up();
    }
    else await page.mouse.click(x, y);
    if (r() < 0.05) await page.keyboard.press('Escape');
    // si un geste a quitté la partie (accueil, liste, Repérage…), on y retourne
    if (i % 40 === 39 && (await page.locator('body').getAttribute('class')) !== 'game') await retourPartie(page);
  }
  expect(journal.erreurs, 'erreurs JavaScript').toEqual([]);
  // la partie enregistrée reste lisible et cohérente : coups comptés = coups enregistrés
  const G = await etatPartie(page, 'phare');
  if (G) {
    for (const [n, sh] of Object.entries(G.shots || {})) {
      expect(Array.isArray(sh)).toBe(true);
      if (G.strokes?.[n]) expect(G.strokes[n]).toBeLessThanOrEqual(sh.length);
    }
  }
});

// Lot 129 : un réseau très faible peut ne jamais répondre, sans erreur. Avant, l'écran de chargement restait là, sans bouton.
test('réseau muet pendant l\'ouverture d\'un parcours : « Pas de réseau » et Réessayer', async ({ page }) => {
  await page.route(/data-hossegor\.json/, () => {}); // jamais de réponse
  await page.goto(`${CHEMIN}?golf=hossegor`);
  await expect(page.locator('#lRetry')).toBeVisible({ timeout: 40_000 }); await expect(page.locator('#lHome')).toBeVisible();
  await page.unroute(/data-hossegor\.json/); await page.locator('#lRetry').click();
  await expect(page.locator('#start')).toBeVisible({ timeout: 60_000 }); await expect(page.locator('#load')).toHaveCount(0, { timeout: 60_000 });
});
test('réseau muet pendant le chargement de la carte LiDAR : le parcours s\'ouvre avec la carte d\'avant', async ({ page }) => {
  await page.route(/lidar\/hossegor\/contours\.json/, () => {});
  await page.goto(`${CHEMIN}?golf=hossegor`);
  await expect(page.locator('#load')).toHaveCount(0, { timeout: 60_000 }); await expect(page.locator('#start')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.classList.contains('carteL'))).toBe(false);
});

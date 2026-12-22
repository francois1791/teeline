// Repérage quand on est vraiment sur le golf : le téléphone envoie un point GPS toutes les secondes ou presque.
// (Les autres essais de Repérage n'en envoient qu'un, au départ : ils ne voyaient pas ce que chaque nouveau point dérange.)
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, menuPartie, rapide, coup, etatPartie } from '../outils/aide.mjs';

test.use(rapide);

// trois points de suite au milieu du trou, à quelques mètres les uns des autres
async function debout(page, id, n) {
  const p = marche(id, n, 6)[3];
  for (const d of [0, 2, 4]) { await gps(page, versLatLon(id, [p[0] + d, p[1]])); await page.waitForTimeout(250); }
}
const etiquette = page => page.locator('#rpTag');

test('Repérage depuis l\'écran de départ, debout sur le trou 5 : toucher le trou 5 l\'ouvre, comme les autres', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await page.locator('#explore').click();
  await expect(page.locator('#rpTab')).toBeVisible();
  await debout(page, 'phare', 5);
  await expect(etiquette(page)).toContainText('Repérage');
  await page.locator('#rpTab .rpCol[data-n="5"]').click();
  await expect(page.locator('#rpHole')).toBeVisible({ timeout: 4000 });
  await expect(etiquette(page)).toContainText(/Trou\s*5/);
  sansErreur(journal);
});

test('Repérage, debout sur le trou 5 : la vue d\'ensemble se déplace au doigt et la croix ramène à l\'écran de départ du premier coup', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await page.locator('#explore').click();
  await expect(page.locator('#rpTab')).toBeVisible();
  await debout(page, 'phare', 5);
  await page.locator('#rpX').click();
  await expect(page.locator('body')).toHaveClass(/menu/, { timeout: 4000 });
  sansErreur(journal);
});

test('Repérage pendant une partie, debout sur le trou 5 : toucher le trou 5 l\'ouvre, la croix ramène à la partie', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page, { trou: 1 });
  await debout(page, 'phare', 5);
  await menuPartie(page, 'rep');
  await expect(page.locator('#rpTab')).toBeVisible();
  await debout(page, 'phare', 5);
  await page.locator('#rpTab .rpCol[data-n="5"]').click();
  await expect(page.locator('#rpHole')).toBeVisible({ timeout: 4000 });
  await expect(etiquette(page)).toContainText(/Trou\s*5/);
  await page.locator('#rpX').click();
  await expect(page.locator('#gBot')).toBeVisible();
  await expect(page.locator('#gTagT')).toHaveText(/Trou 1$/i);
  sansErreur(journal);
});

// Le GPS renvoie sans cesse la même position (à 2 cm près) : rien ne doit bouger tout seul à l'écran.
const immobile = async (page, id, p, ms) => { for (let t = 0, k = 0; t < ms; t += 250) { await gps(page, versLatLon(id, [p[0] + (++k % 2) * .02, p[1]])); await page.waitForTimeout(130); } };
const etiquettes = page => page.locator('#mesLb .mT').evaluateAll(L => L.map(e => [parseFloat(e.style.left), parseFloat(e.style.top)]));
const ecart = (a, b) => Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1])));

test('Mesurer pendant une partie, GPS en marche : la carte et le point mesuré restent où on les a mis', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page, { trou: 1 });
  const p = marche('phare', 1, 6)[2];
  await immobile(page, 'phare', p, 500);
  await menuPartie(page, 'mesure');
  await expect(page.locator('#mesLb .mT')).toHaveCount(2);
  await immobile(page, 'phare', p, 750);
  const a = await etiquettes(page);
  await immobile(page, 'phare', p, 1500);
  expect(ecart(a, await etiquettes(page)), 'la mesure n\'a pas bougé (en points d\'écran)').toBeLessThan(2);
  // on zoome : le GPS ne ramène pas la vue d'avant
  await page.mouse.move(196, 380); await page.mouse.wheel(0, -300); await immobile(page, 'phare', p, 750);
  const b = await etiquettes(page);
  expect(ecart(a, b), 'le zoom a bien changé la vue').toBeGreaterThan(4);
  await immobile(page, 'phare', p, 1500);
  expect(ecart(b, await etiquettes(page)), 'la vue choisie reste').toBeLessThan(2);
  sansErreur(journal);
});

test('un coup choisi, puis « Déplacer », GPS en marche : le coup reste choisi et se pose où on touche', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page, { trou: 1 });
  const [, p1, p2] = marche('phare', 1, 5);
  await immobile(page, 'phare', p1, 500);
  await coup(page);
  await immobile(page, 'phare', p2, 500);
  const avant = (await etatPartie(page, 'phare')).shots[1][0].slice(0, 2);
  // toucher la balle notée, sur la carte
  const c = await page.evaluate(() => 0).then(() => page.locator('#view canvas').first().boundingBox());
  let choisi = false;
  for (let y = c.y + 90; y < c.y + 560 && !choisi; y += 9) { // la balle est sur la ligne de jeu : on balaie l'axe de l'écran
    for (const dx of [0, -22, 22]) { await page.mouse.click(196 + dx, y); if (await page.locator('#shotBar').isVisible()) { choisi = true; break; } }
  }
  expect(choisi, 'la balle notée se touche sur la carte').toBe(true);
  await immobile(page, 'phare', p2, 1200);
  await expect(page.locator('#shotBar'), 'toujours choisi').toBeVisible();
  await page.locator('#shotMove').click();
  await immobile(page, 'phare', p2, 700);
  await page.mouse.click(120, 300);
  await expect.poll(async () => (await etatPartie(page, 'phare')).shots[1][0].slice(0, 2)).not.toEqual(avant);
  expect((await etatPartie(page, 'phare')).shots[1], 'toujours un seul coup').toHaveLength(1);
  sansErreur(journal);
});

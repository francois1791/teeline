// Pénalités : balle perdue ou hors limites (coup et distance), zone à pénalité (drop), et ce qu'on corrige après coup.
// Le GPS renvoie sans cesse la même position, comme un vrai téléphone (voir TEE_GPS=continu dans aide.mjs).
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, menuPartie, rapide, coup, dansLeTrou, etatPartie } from '../outils/aide.mjs';

test.use(rapide);

const TROU = 1, pas = marche('phare', TROU, 7);
const aller = (page, k) => gps(page, versLatLon('phare', pas[k]));
const coups = async page => (await etatPartie(page, 'phare')).shots[TROU] || [];
const genres = async page => (await coups(page)).map(e => e[2] || 'coup').join(' ');
const score = async page => (await etatPartie(page, 'phare')).strokes[TROU] || 0;
const penalite = async (page, bouton) => { await menuPartie(page, 'pen'); await expect(page.locator('#penDlg')).toBeVisible(); await page.locator(bouton).click(); await expect(page.locator('#penDlg')).toBeHidden(); };

// Touche la carte jusqu'à sélectionner l'entrée voulue (« Drop », « Coup 1 »…) : les repères sont sur l'axe du trou.
async function choisir(page, titre) {
  const vus = new Set();
  for (let y = 110; y < 620; y += 15) for (const x of [196, 176, 216]) {
    await page.mouse.click(x, y);
    if (!await page.locator('#shotBar').isVisible()) continue;
    const t = await page.locator('#shotT').textContent(); vus.add(t.split(' · ')[0]);
    if (titre.test(t)) return t;
    await page.locator('#shotX').click();
  }
  throw new Error(`« ${titre} » introuvable sur la carte ; vus : ${[...vus].join(', ')}`);
}

test('hors limites ou balle perdue : deux coups de plus, on rejoue du même endroit', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await aller(page, 2); await coup(page);
  await penalite(page, '#penOB');
  await expect(page.locator('#toastT')).toContainText('retourne');
  expect(await genres(page)).toBe('coup x p');
  expect(await score(page), 'le coup, la balle perdue, la pénalité').toBe(3);
  const [a, x, p] = await coups(page);
  expect([x.slice(0, 2), p.slice(0, 2)], 'notées là où le coup perdu a été joué').toEqual([a.slice(0, 2), a.slice(0, 2)]);
  await expect(page.locator('#undoB'), '« Annuler » (le coup) ne reste pas après une pénalité').toBeHidden();
  await aller(page, 4); await coup(page);
  expect(await score(page)).toBe(4);
  await aller(page, 6); await dansLeTrou(page);
  expect(await score(page), 'avec la balle dans le trou').toBe(5);
  await expect(page.locator('#sVal')).toHaveText('5');
  await page.locator('#bOpt').click();
  await expect(page.locator('#gMenu [data-m="pen"]'), 'trou fini : plus de pénalité').toBeDisabled();
  sansErreur(journal);
});

test('zone à pénalité : un coup de pénalité, puis un drop qui ne compte pas ; un drop effacé se redemande', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await aller(page, 3);
  await penalite(page, '#penHZ'); // la balle est dans l'eau, pas encore notée
  expect(await genres(page)).toBe('coup p');
  expect(await score(page)).toBe(2);
  await expect(page.locator('#ball')).toHaveClass(/\bdrop\b/);
  await aller(page, 2); await coup(page);
  await expect(page.locator('#remDit')).toHaveText('Drop noté');
  expect(await genres(page)).toBe('coup p d');
  expect(await score(page), 'le drop ne compte pas').toBe(2);
  // drop noté au mauvais endroit : on l'efface, l'app le redemande
  await page.waitForFunction(() => !document.getElementById('gBot').classList.contains('note'));
  await choisir(page, /^Drop/);
  await page.locator('#shotDel').click();
  expect(await genres(page)).toBe('coup p');
  await expect(page.locator('#ball'), 'le panneau redemande le drop').toHaveClass(/\bdrop\b/);
  await coup(page);
  expect(await genres(page)).toBe('coup p d');
  expect(await score(page), 'toujours deux coups').toBe(2);
  await aller(page, 5); await coup(page);
  expect(await score(page)).toBe(3);
  sansErreur(journal);
});

test('une balle déplacée emmène la pénalité notée au même endroit', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await aller(page, 3); await coup(page);
  await penalite(page, '#penHZ');
  expect(await genres(page)).toBe('coup p');
  await expect(page.locator('#toast'), 'choisir() touche toute la carte : il ne doit pas tomber sur « Annuler »').toBeHidden();
  await aller(page, 1);
  await choisir(page, /^Coup 1/);
  await page.locator('#shotMove').click();
  await page.mouse.click(140, 330);
  await expect.poll(async () => { const [a, p] = await coups(page); return JSON.stringify(a.slice(0, 2)) === JSON.stringify(p.slice(0, 2)); }).toBe(true);
  const [a] = await coups(page);
  expect(Math.hypot(a[0] - pas[3][0], a[1] - pas[3][1]), 'elle a bien bougé').toBeGreaterThan(3);
  sansErreur(journal);
});

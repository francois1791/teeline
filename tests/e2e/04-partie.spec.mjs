// Une partie de bout en bout, comme sur le parcours : GPS simulé, « Coup » à chaque balle,
// appui long = balle dans le trou, trou suivant, carte de score, fin de partie.
// Puis les situations qui cassent les apps : fermeture brutale, appuis répétés, changements de trou rapides,
// partie de 5 heures, changement de fuseau horaire, perte du réseau.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, GOLFS, donnees, versLatLon, marche, gps,
  distanceAffichee, etatPartie, menuPartie, rapide, couperServices, CHEMIN } from '../outils/aide.mjs';

test.use(rapide);

// « Coup » : l'app ignore un 2e appui dans la même seconde, on attend donc un peu plus d'une seconde
export async function coup(page) {
  await page.waitForTimeout(1100);
  await page.locator('#ball').click();
}
// Appui long (0,7 s) sur « Coup » = balle dans le trou
export async function dansLeTrou(page) {
  const b = await page.locator('#ball').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(950);
  await page.mouse.up();
  await expect(page.locator('#nextTee')).toBeVisible();
}
// Réouverture de l'app : l'écran du parcours propose « Reprendre » (partie en cours)
export async function reprendre(page, texte) {
  await expect(page.locator('body')).toHaveClass('menu');
  if (texte) await expect(page.locator('#menu')).toContainText(texte);
  await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#resume').click();
  await expect(page.locator('body')).toHaveClass('game');
}
// Joue un trou en 3 coups : 2 balles enregistrées au GPS sur la ligne de jeu, puis dans le trou
export async function jouerTrou(page, id, n) {
  const [, p1, p2] = marche(id, n, 4);
  await gps(page, versLatLon(id, p1));
  await coup(page);
  await gps(page, versLatLon(id, p2));
  await coup(page);
  await dansLeTrou(page);
}

test('partie complète de 9 trous à L\'Impératrice : score, carte de score et fin de partie justes', async ({ page, journal }) => {
  const id = 'imperatrice', D = donnees(id);
  await ouvrirParcours(page, id);
  await demarrerPartie(page);
  for (const h of D.holes) {
    await expect(page.locator('#gTagT')).toHaveText(new RegExp(`Trou ${h.n}$`, 'i'));
    await expect(page.locator('#gTagP')).toHaveText(new RegExp(`Par ${h.par}$`, 'i'));
    await jouerTrou(page, id, h.n);
    await expect(page.locator('#sVal')).toHaveText('3');
    await expect(page.locator('#nextTee')).toContainText(h.n < D.holes.length ? `Trou ${h.n + 1}` : 'Fin de partie');
    await page.locator('#nextTee').click();
  }
  // Fin de partie : 27 coups pour un par 29 → −2
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#sheetH')).toHaveText('Partie terminée');
  await expect(page.locator('#endBox')).toContainText('27');
  await expect(page.locator('#score .scTot')).toContainText('27');
  const G = await etatPartie(page, id);
  expect(Object.keys(G.done).length, 'trous finis').toBe(9);
  expect(G.fin, 'heure de fin enregistrée').toBeTruthy();
  expect(Object.values(G.strokes).reduce((a, b) => a + b, 0)).toBe(27);
  // Sans compte : la partie finie est gardée 24 h pour être rangée dans un compte créé ensuite
  const gardee = await page.evaluate(() => JSON.parse(localStorage.getItem('tee.invite.finies') || '{}'));
  const p = Object.values(gardee)[0]?.p;
  expect(p?.total, 'partie gardée pour un futur compte').toBe(27);
  expect(p?.scores).toEqual([3, 3, 3, 3, 3, 3, 3, 3, 3]);
  await page.screenshot({ path: test.info().outputPath('fin-de-partie.png') });
  sansErreur(journal);
});

test('fermeture brutale en pleine partie : tout est retrouvé à la réouverture', async ({ page, context, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const [, p1, p2] = marche('phare', 1, 4);
  await gps(page, versLatLon('phare', p1));
  await coup(page);
  await gps(page, versLatLon('phare', p2));
  await coup(page);
  const avant = await etatPartie(page, 'phare');
  expect(avant.shots[1].length).toBe(2);
  await page.close({ runBeforeUnload: false }); // l'app est tuée, sans prévenir
  const page2 = await context.newPage();
  await page2.goto(`${CHEMIN}?golf=phare`);
  await reprendre(page2, /Trou 1 · 2 coups/);
  await expect(page2.locator('#gTagT')).toHaveText(/Trou 1$/i);
  await expect(page2.locator('#sVal')).toHaveText('2');
  const apres = await etatPartie(page2, 'phare');
  expect(apres.shots).toEqual(avant.shots);
  // et depuis l'accueil, la ligne du haut propose de reprendre
  await page2.goto(CHEMIN);
  await expect(page2.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Reprendre la partie, Le Phare/);
  sansErreur(journal);
});

test('appuis répétés sur « Coup » : un seul coup enregistré', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await page.waitForTimeout(1100);
  for (let i = 0; i < 6; i++) await page.locator('#ball').click({ delay: 10 });
  await page.waitForTimeout(300);
  expect((await etatPartie(page, 'phare')).shots[1].length).toBe(1);
  // un 2e appui au même endroit, plus tard : l'app demande confirmation au lieu de compter un coup de plus
  await coup(page);
  await expect(page.locator('#toast')).toContainText(/déjà enregistrée ici/);
  expect((await etatPartie(page, 'phare')).shots[1].length).toBe(1);
  sansErreur(journal);
});

test('changements de trou rapides (carte de score, double appui sur « Trou suivant ») : jamais de trou sauté', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  // double appui sur « Trou 2 » après avoir fini le 1 : on doit arriver au 2, pas au 3
  await page.evaluate(() => document.getElementById('holed').click());
  await expect(page.locator('#nextTee')).toBeVisible();
  await page.locator('#nextTee').dblclick();
  await expect(page.locator('#gTagT')).toHaveText(/Trou 2$/i);
  // sauts rapides par la carte de score, sans attendre la fin des animations
  for (const n of [9, 3, 15, 4, 18, 7]) {
    await page.locator('#bOpt').click();
    await page.locator('#gMenu [data-m="carte"]').click();
    await page.locator('#score .h', { hasText: new RegExp(`^${n}$`) }).first().click();
  }
  await page.waitForTimeout(800);
  const G = await etatPartie(page, 'phare');
  expect(G.start + G.i).toBe(7);
  await expect(page.locator('#gTagT')).toHaveText(/Trou 7$/i);
  // la distance affichée est bien celle du trou 7
  const p = marche('phare', 7, 4)[1];
  await gps(page, versLatLon('phare', p));
  const [px, pz] = donnees('phare').holes.find(x => x.n === 7).p.at(-1);
  await expect.poll(() => distanceAffichee(page)).toBe(Math.round(Math.hypot(px - p[0], pz - p[1])));
  sansErreur(journal);
});

test('partie de 5 heures (pause déjeuner comprise) : la partie est gardée et le temps de jeu est juste', async ({ page, journal }) => {
  // Partie commencée il y a 5 h, 17 trous joués : on la met dans le téléphone comme si l'app l'avait enregistrée
  const id = 'phare', D = donnees(id), t0 = Date.now() - 5 * 3600e3;
  const strokes = {}, done = {}, shots = {};
  for (const h of D.holes.slice(0, 17)) {
    const pin = h.p.at(-1);
    strokes[h.n] = h.par; done[h.n] = true;
    shots[h.n] = Array.from({ length: h.par }, (_, k) => k === h.par - 1 ? [pin[0], pin[1], '', null, t0 + h.n * 1000e3] : [h.p[0][0] + 20 * (k + 1), h.p[0][1], '', null, t0 + (h.n - 1) * 1000e3 + k * 1e5]);
  }
  const G = { start: 1, i: 16, strokes, shots, done, tee: 'white', id: '11111111-2222-4333-8444-555555555555', t0, vu: Date.now() - 50 * 60e3, col: '#3ba7ff' };
  await page.addInitScript(([k, g]) => { if (!sessionStorage.getItem('pose')) { localStorage.setItem(k, JSON.stringify(g)); sessionStorage.setItem('pose', '1'); } }, [`${GOLFS[id].cle}.partie.v1`, G]);
  await page.goto(`${CHEMIN}?golf=${id}`);
  await reprendre(page);
  await expect(page.locator('#gTagT')).toHaveText(/Trou 17$/i);
  await page.locator('#nextTee').click();
  await expect(page.locator('#gTagT')).toHaveText(/Trou 18$/i);
  await jouerTrou(page, id, 18);
  await page.locator('#nextTee').click();
  await expect(page.locator('#sheetH')).toHaveText('Partie terminée');
  await expect(page.locator('#shSt')).toContainText(/Temps\s*5:0\d/);
  const fin = await etatPartie(page, id);
  expect(Object.keys(fin.done).length).toBe(18);
  sansErreur(journal);
});

test('changement de fuseau horaire en cours de partie (voyage, réglage auto de l\'iPhone) : rien n\'est perdu', async ({ browser, page, journal }) => {
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  await jouerTrou(page, 'imperatrice', 1);
  const avant = await etatPartie(page, 'imperatrice');
  const etat = await page.context().storageState();
  const ctx = await browser.newContext({ ...test.info().project.use, storageState: etat, timezoneId: 'America/New_York', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await couperServices(ctx);
  const p2 = await ctx.newPage();
  const erreurs = []; p2.on('pageerror', e => erreurs.push(e.message));
  try {
    await p2.goto(`${CHEMIN}?golf=imperatrice`);
    await reprendre(p2);
    const apres = await etatPartie(p2, 'imperatrice');
    expect(apres.strokes).toEqual(avant.strokes);
    expect(apres.t0).toBe(avant.t0);
    expect(erreurs).toEqual([]);
  } finally { await ctx.close(); }
  sansErreur(journal);
});

test('réseau coupé en pleine partie (mode avion) : on continue à jouer, la distance suit le GPS', async ({ page, context, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const [, p1, p2] = marche('phare', 1, 4);
  await context.setOffline(true);
  await gps(page, versLatLon('phare', p1));
  await coup(page);
  const d1 = await distanceAffichee(page);
  await gps(page, versLatLon('phare', p2));
  await expect.poll(() => distanceAffichee(page)).not.toBe(d1);
  await coup(page);
  expect((await etatPartie(page, 'phare')).shots[1].length).toBe(2);
  await context.setOffline(false);
  sansErreur(journal);
});

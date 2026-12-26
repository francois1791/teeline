// Une partie de bout en bout, comme sur le parcours : GPS simulé, appui long sur le panneau du bas à chaque balle,
// panneau glissé à gauche puis drapeau vert = balle dans le trou, trou suivant, carte de score, fin de partie.
// Puis les situations qui cassent les apps : fermeture brutale, appuis répétés, changements de trou rapides,
// partie de 5 heures, changement de fuseau horaire, perte du réseau.
import { test, expect, annulerCoup, sansErreur, ouvrirParcours, demarrerPartie, GOLFS, donnees, versLatLon, marche, gps,
  distanceAffichee, etatPartie, rapide, couperServices, CHEMIN, coup, dansLeTrou, jouerTrou, reprendre, appuiPanneau, glisser, drapeau, sansBulleAuto, rappelDuGeste } from '../outils/aide.mjs';

test.use(rapide);

test('partie complète de 9 trous à L\'Impératrice : score, carte de score et fin de partie justes', async ({ page, journal }) => {
  test.setTimeout(420_000); // 5 secondes d'« Annuler » après chaque coup, 18 coups
  const id = 'imperatrice', D = donnees(id);
  await ouvrirParcours(page, id);
  await demarrerPartie(page);
  for (const h of D.holes) {
    await expect(page.locator('#gTagT')).toHaveText(new RegExp(`Trou ${h.n}$`, 'i'));
    await expect(page.locator('#gTagP')).toHaveText(new RegExp(`Par ${h.par}$`, 'i'));
    await jouerTrou(page, id, h.n);
    await expect(page.locator('#remV'), 'à la place de la distance').toHaveText('Trou fini');
    await expect(page.locator('#remS')).toHaveText('3 coups');
    await expect(page.locator('#sVal'), 'le score du trou, en grand').toBeVisible();
    await expect(page.locator('#sVal')).toHaveText('3');
    await expect(page.locator('#sLab')).toHaveText({ 0: 'Par', '-1': 'Birdie', '-2': 'Eagle' }[3 - h.par]);
    await expect(page.locator('#nextTee')).toContainText(h.n < D.holes.length ? `Trou ${h.n + 1}` : 'Fin de partie');
    await page.locator('#nextTee').click();
  }
  // Fin de partie : 27 coups pour un par 29 → −2
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#sheetH')).toHaveText('Partie terminée');
  await expect(page.locator('#shChr .shBig'), 'le total et l\'écart au par, en grand').toHaveText(/^27\s*−2$/);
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
  const apres = await etatPartie(page2, 'phare');
  expect(apres.strokes[1], 'le compte des coups').toBe(2);
  expect(apres.shots).toEqual(avant.shots);
  // et depuis l'accueil, la ligne du haut propose de reprendre
  await page2.goto(CHEMIN);
  await expect(page2.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Reprendre la partie, Le Phare/);
  sansErreur(journal);
});

test('touchers courts répétés sur le panneau : rien n\'est noté ; un glissé = un seul coup', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await sansBulleAuto(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await expect(page.locator('#remV')).toHaveAttribute('aria-label', /\d+ mètres/);
  await expect(page.locator('#aideB'), 'pas de bulle d\'aide avant le toucher').toBeHidden();
  const notes = async () => (await etatPartie(page, 'phare'))?.shots?.[1]?.length ?? 0;
  // six touchers courts de suite, comme un doigt nerveux ou un téléphone qui frotte dans la poche :
  // rien n'est noté, la bulle d'aide rappelle le geste, puis elle repart seule (4 secondes)
  for (let i = 0; i < 6; i++) await appuiPanneau(page, 40);
  await rappelDuGeste(page);
  expect(await notes(), 'un toucher court ne note rien').toBe(0);
  await expect(page.locator('#aideB'), 'la bulle repart seule').toBeHidden({ timeout: 7000 });
  await coup(page);
  await expect(page.locator('#remDit')).toHaveText('1er coup noté');
  expect(await notes()).toBe(1);
  // lâché avant le bout, le bouton revient et rien n'est noté
  await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 8000 }); await page.waitForTimeout(450);
  await glisser(page, 150); await page.waitForTimeout(500);
  expect(await page.locator('#ball').evaluate(b => b.style.getPropertyValue('--x')), 'le bouton est revenu').toBe('0px');
  expect(await notes(), 'lâché trop tôt : rien de plus').toBe(1);
  // plus tard, au même endroit : l'app demande confirmation au lieu de compter un coup de plus
  await coup(page);
  await expect(page.locator('#toast')).toContainText(/déjà enregistrée ici/);
  expect(await notes()).toBe(1);
  sansErreur(journal);
});

test('« Annuler » juste après un coup noté : le coup est retiré, puis on peut le marquer à nouveau', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  const notes = async () => (await etatPartie(page, 'phare'))?.shots?.[1]?.length ?? 0;
  await coup(page);
  await expect(page.locator('#remDit')).toHaveText('1er coup noté');
  expect(await notes()).toBe(1);
  await annulerCoup(page); // le bouton ramené à sa place pendant le compte à rebours (lot 164)
  await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/);
  expect(await notes(), 'coup retiré').toBe(0);
  expect((await etatPartie(page, 'phare')).strokes[1], 'plus rien dans le compte').toBeFalsy();
  await coup(page);
  await expect(page.locator('#remDit')).toHaveText('1er coup noté');
  expect(await notes()).toBe(1);
  // sans y toucher, le compte à rebours finit, le bouton revient et le coup reste
  await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 8000 });
  expect(await notes()).toBe(1);
  sansErreur(journal);
});

const auDrapeau = async page => { await gps(page, versLatLon('phare', drapeau('phare', 1))); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/, { timeout: 8000 }); await page.waitForTimeout(500); };

test('près du drapeau : le bouton attend au milieu ; lâché avant le bout, rien ; à droite un coup, à gauche le trou est fini', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await coup(page); await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 8000 });
  await expect(page.locator('#gBot'), 'loin du drapeau : un seul sens').not.toHaveClass(/\bpres\b/);
  await auDrapeau(page);
  await glisser(page, -70); await page.waitForTimeout(500);
  expect((await etatPartie(page, 'phare')).done?.[1], 'lâché trop tôt : trou pas fini').toBeFalsy();
  await glisser(page, 340); await expect(page.locator('#remDit')).toHaveText('2e coup noté'); await expect(page.locator('#gBot')).toHaveClass(/\bnote\b/);
  await dansLeTrou(page);
  const G = await etatPartie(page, 'phare');
  expect(G.done?.[1]).toBeTruthy(); expect(G.strokes[1]).toBe(3);
  sansErreur(journal);
});

test('trou fini puis toucher aussitôt au même endroit : le trou suivant n\'est pas passé', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await auDrapeau(page);
  await page.evaluate(() => { // le 2e toucher part dès que « Trou 2 » apparaît, sans dépendre de la vitesse de la machine
    const b = document.getElementById('nextTee'); new MutationObserver((_, o) => { if (!b.hidden) { o.disconnect(); setTimeout(() => { window.__touche = 1; b.click(); }, 250); } }).observe(b, { attributes: true });
  });
  await glisser(page, -340); await page.waitForFunction(() => window.__touche);
  await page.waitForTimeout(700);
  await expect(page.locator('#gTagT')).toHaveText(/Trou 1$/i);
  const G = await etatPartie(page, 'phare'); expect(G.i).toBe(0); expect(G.done?.[1]).toBeTruthy(); expect(G.strokes[1], 'trou en un').toBe(1);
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

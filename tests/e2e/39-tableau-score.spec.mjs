// Lot 159 (25 décembre) : le tableau de score à droite de la distance, choisi par francois sur planches (« le panneau complet »).
// Une case par coup jusqu'au par, la noire est le coup à jouer ; au bout de la ligne le score de la partie ; dessous, ce que vaut le coup à jouer.
// Il prend la place de « N coups » et de « au drapeau » ; « coup noté », le mot du geste, le GPS et « hors du golf » reprennent la place le temps de se montrer.
import { test, expect, rapide, CHEMIN, versLatLon, marche, drapeau, trou, gps, glisser, pointPanneau, ouvrirParcours, demarrerPartie, reprendre, dansLeTrou, espionGps, sansBulleAuto, sansErreur } from '../outils/aide.mjs';
test.use(rapide);
const SORTIE = process.env.TEE_PHOTOS, photo = (page, n) => SORTIE ? page.screenshot({ path: `${SORTIE}/${n}.png` }) : null;
const P = marche('phare', 1, 9), PIN = drapeau('phare', 1);
const aller = (page, p) => gps(page, versLatLon('phare', p));
// le texte d'un élément du panneau, vide s'il n'est pas affiché
const lu = (page, id) => page.locator(id).evaluate(e => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width ? e.textContent.trim() : '');
// le tableau tel qu'on le voit : ses cases (« 3:c » la noire, « 4:f » une case à venir), le mot du bas, le score de la partie, sa place
const tab = page => page.evaluate(() => { const q = i => document.getElementById(i), B = q('remB'), vis = e => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
  const b = B.getBoundingClientRect(), v = q('remV').getBoundingClientRect(), r = B.closest('.rem').getBoundingClientRect();
  return { vu: vis(B), cases: [...B.querySelectorAll('.r1 i:not(.v)')].map(i => i.textContent + (i.className ? ':' + i.className : '')), ecart: !!B.querySelector('.r1 i.v'),
    mot: [...B.querySelectorAll('.r2 .ml,.r2 .mc')].filter(vis).map(e => e.textContent).join('|'), partie: [...B.querySelectorAll('.t,.t2')].filter(vis).map(e => e.textContent).join('|'),
    jeu: Math.round(b.left - v.right), droite: Math.round(r.right - b.right), dessous: Math.round(r.bottom - b.bottom), large: Math.round(b.width), forme: B.className, dit: B.getAttribute('aria-label'),
    coupe: [...B.querySelectorAll('.r1 i,.t,.r2>span')].filter(vis).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) }; });
const tient = (t, l, quoi) => { expect.soft(t.vu, `${quoi} : le tableau est affiché`).toBe(true); expect.soft(t.jeu, `${quoi} : il ne touche pas la distance`).toBeGreaterThanOrEqual(8);
  expect.soft(t.droite, `${quoi} : il ne sort pas à droite`).toBeGreaterThanOrEqual(0); expect.soft(t.coupe, `${quoi} : rien de coupé`).toEqual([]); };
const sansNote = page => expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 9000 });

// Une partie du Phare en cours, rangée dans le téléphone : les trous d'avant finis, puis k coups au trou n, la balle à « part » du chemin
function partie(n, k, part, finis = { 1: 6, 2: 3, 3: 4, 4: 5, 5: 4 }) { // par 5 3 5 4 3 : +1, +1, Par, +1, +2
  const L = m => trou('phare', m).p, long = m => L(m).slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - L(m)[i][0], q[1] - L(m)[i][1]), 0);
  const sur = (m, s) => { const p = L(m); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (s <= d || i === p.length - 1) { const t = Math.max(0, Math.min(1, s / d)); return [+(a[0] + (b[0] - a[0]) * t).toFixed(1), +(a[1] + (b[1] - a[1]) * t).toFixed(1)]; } s -= d; } return p.at(-1); };
  const shots = {}, strokes = {}, done = {};
  for (let m = 1; m < n; m++) { const c = finis[m], l = []; for (let i = 1; i < c; i++) l.push([...sur(m, long(m) * Math.min(.97, i / (c - 1.6))), '', null, 0]); l.push([...L(m).at(-1), '', null, 0]); shots[m] = l; strokes[m] = c; done[m] = true; }
  const ou = long(n) * part; shots[n] = Array.from({ length: k }, (_, j) => [...sur(n, ou * (j + 1) / k), '', null, 0]); if (k) strokes[n] = k;
  return { G: { start: 1, i: n - 1, strokes, shots, done, tee: 'yellow', id: '11111111-2222-4333-8444-555555555555', col: '#2b2a26' }, balle: sur(n, ou) };
}
async function ouvrirPartie(page, n, k, part) {
  const { G, balle } = partie(n, k, part);
  await page.addInitScript(g => { try { if (!sessionStorage.getItem('pose')) { sessionStorage.setItem('pose', '1'); localStorage.setItem('tee.aideCoup', '{"m":9,"f":9}'); g.t0 = Date.now() - 4200000; g.vu = Date.now(); localStorage.setItem('golfPhare.partie.v1', JSON.stringify(g)); } } catch (e) {} }, G);
  await page.context().setGeolocation({ ...versLatLon('phare', balle), accuracy: 4 });
  await page.goto(`${CHEMIN}?golf=phare`); await reprendre(page); await aller(page, [balle[0] + .2, balle[1]]);
  await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/, { timeout: 15000 });
}

for (const [l, h] of [[393, 852], [320, 568]]) test.describe(`${l} × ${h}`, () => {
  test.use({ viewport: { width: l, height: h } });
  const serre = l < 350; // écran étroit : le mot seul (« Albatros »), le score de la partie sur la ligne du bas

  test('le tableau prend la place de « au drapeau » ; « coup noté » et « Annuler » le remplacent cinq secondes', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
    // le banc démarre au club-house : « hors du golf » reste écrit, le tableau attend
    await expect.poll(() => lu(page, '#remS')).toBe('hors du golf'); expect((await tab(page)).vu, 'hors du golf : pas de tableau').toBe(false);
    await aller(page, P[0]); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/);
    let t = await tab(page); tient(t, l, 'au départ'); await photo(page, `39-depart-${l}`);
    expect(t.cases, 'par 5 : cinq cases, la première est noire').toEqual(['1:c', '2:f', '3:f', '4:f', '5:f']); expect(t.ecart).toBe(false);
    expect(t.mot).toBe('Départ'); expect(t.partie, 'aucun trou fini : un tiret').toBe('—'); expect(t.dit).toBe('Départ');
    expect(await lu(page, '#remS'), '« au drapeau » laisse la place').toBe(''); expect(await lu(page, '#remC')).toBe('');
    expect(t.forme, serre ? 'écran étroit : forme serrée' : 'grand écran : la grande forme').toBe(serre ? 't3 m1 s1' : '');
    // un coup : « 1er coup noté » et le rond « Annuler » prennent la place
    await aller(page, P[3]); await glisser(page, 340); await page.waitForTimeout(600);
    await expect(page.locator('#gBot')).toHaveClass(/\bnote\b/); expect(await lu(page, '#remN')).toBe('1er coup noté'); expect((await tab(page)).vu, 'pendant « coup noté », pas de tableau').toBe(false);
    await expect(page.locator('#undoB')).toBeVisible(); await photo(page, `39-note-${l}`);
    // « Annuler » : le tableau revient tout de suite, la case 1 est de nouveau noire
    await page.locator('#undoB').click(); await page.waitForTimeout(500); await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/);
    t = await tab(page); tient(t, l, 'après « Annuler »'); expect(t.cases[0]).toBe('1:c');
    // le coup est noté pour de bon : cinq secondes plus tard la case 2 est noire, le mot dit ce que vaut le coup
    await glisser(page, 340); await page.waitForTimeout(600); await sansNote(page); await page.waitForTimeout(300);
    t = await tab(page); tient(t, l, 'deuxième coup'); await photo(page, `39-coup2-${l}`);
    expect(t.cases).toEqual(['1', '2:c', '3:f', '4:f', '5:f']); expect(t.mot).toBe(serre ? 'Albatros' : 'pour l’albatros'); expect(t.dit).toBe('1 coup, pour l’albatros');
    expect(await lu(page, '#remC'), '« 1 coup » n\'est plus écrit à part').toBe(''); expect(await lu(page, '#remS')).toBe('');
    sansErreur(journal);
  });

  test('près du drapeau : le mot du geste remplace le tableau pendant que le bouton glisse', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
    await aller(page, P[0]); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/);
    await aller(page, P[4]); await glisser(page, 340); await expect(page.locator('#gBot')).toHaveClass(/\bnote\b/); await sansNote(page);
    await aller(page, [PIN[0] + 4, PIN[1] + 4]); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/); await page.waitForTimeout(500);
    expect(await lu(page, '#remG')).toBe(''); expect((await tab(page)).vu).toBe(true);
    const [x, y] = await pointPanneau(page); await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x - 50, y, { steps: 5 }); await page.waitForTimeout(150);
    expect(await lu(page, '#remG')).toBe('dans le trou'); expect((await tab(page)).vu, 'le mot du geste prend la place du tableau').toBe(false); await photo(page, `39-geste-${l}`);
    await page.mouse.move(x + 50, y, { steps: 8 }); await page.waitForTimeout(150); expect(await lu(page, '#remG')).toBe('encore un coup'); expect((await tab(page)).vu).toBe(false);
    await page.mouse.move(x, y, { steps: 5 }); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(500);
    expect(await lu(page, '#remG'), 'bouton revenu au milieu : le mot s\'efface').toBe(''); const t = await tab(page); tient(t, l, 'bouton revenu'); expect(t.cases[1]).toBe('2:c');
    sansErreur(journal);
  });

  test('par dépassé : une case de plus, à l\'écart ; trou fini, le trou suivant compte la partie', async ({ page, journal }) => {
    await ouvrirPartie(page, 6, 5, .97); // trou 6, par 4, cinq coups joués, à 10 m du drapeau ; cinq trous finis à +2
    let t = await tab(page); tient(t, l, 'par dépassé'); await photo(page, `39-depasse-${l}`);
    expect(t.cases).toEqual(['1', '2', '3', '4', '6:c']); expect(t.ecart, 'la case 6 est à l\'écart').toBe(true);
    expect(t.mot).toBe(serre ? 'Double bogey' : 'pour le double'); expect(t.partie).toBe('+2'); expect(t.dit).toBe('5 coups, pour le double, Score +2');
    // dans le trou en 6 (double bogey) : au départ du 7, la partie est à +4
    await aller(page, drapeau('phare', 6)); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/, { timeout: 8000 }); await dansLeTrou(page);
    expect((await tab(page)).vu, 'trou fini : plus de tableau').toBe(false);
    await page.locator('#nextTee').click(); await page.waitForTimeout(600); await aller(page, trou('phare', 7).p[0]);
    await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/, { timeout: 15000 }); await page.waitForTimeout(300);
    t = await tab(page); tient(t, l, 'trou suivant'); expect(t.cases).toEqual(['1:c', '2:f', '3:f', '4:f']); expect(t.mot).toBe('Départ'); expect(t.partie).toBe('+4');
    sansErreur(journal);
  });
});

test('GPS perdu : le message reprend la place, avec le nombre de coups ; le signal revenu, le tableau revient', async ({ page, journal }) => {
  await espionGps(page); await ouvrirPartie(page, 6, 2, .6); await page.waitForTimeout(1500);
  expect((await tab(page)).cases).toEqual(['1', '2', '3:c', '4:f']); expect((await tab(page)).mot).toBe('pour le birdie');
  await page.evaluate(() => window.__teeErreurGps.forEach(f => f({ code: 2, message: 'perdu', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }))); await page.waitForTimeout(800);
  expect(await lu(page, '#remS')).toBe('GPS perdu'); expect(await lu(page, '#remC')).toBe('2 coups'); expect((await tab(page)).vu, 'GPS perdu : pas de tableau').toBe(false);
  const b = partie(6, 2, .62).balle; await aller(page, b); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/, { timeout: 15000 }); expect((await tab(page)).vu).toBe(true);
  sansErreur(journal);
});

// lot 158 : la feuille d'un coup choisi cache la barre (visibility:hidden) ; le tableau forçait « visible » et dépassait au-dessus de la feuille
test('un coup choisi sur la carte : la barre se cache sous la feuille du coup, le tableau avec elle', async ({ page, journal }) => {
  await ouvrirPartie(page, 6, 2, .6); await page.waitForTimeout(800); expect((await tab(page)).vu).toBe(true);
  await page.evaluate(() => window.TEE_NAV.go({ ...window.TEE_NAV.snap(), t: 'shot0' })); await expect(page.locator('#shotBar')).toBeVisible(); await page.waitForTimeout(700);
  expect((await tab(page)).vu, 'feuille du coup ouverte : le tableau ne dépasse pas au-dessus').toBe(false); await photo(page, '39-coup-choisi');
  await page.locator('#shotX').click(); await expect(page.locator('#shotBar')).toBeHidden(); await page.waitForTimeout(500);
  expect((await tab(page)).vu, 'feuille refermée : le tableau revient').toBe(true);
  sansErreur(journal);
});

// le plus petit écran, dans chaque langue de l'app ; au Royaume-Uni la distance est en yards (« yd » prend plus de place que « m »)
for (const [loc, depart, eagle, bogey] of [['de-DE', 'Abschlag', 'Eagle', 'Bogey'], ['en-GB', 'Tee', 'Eagle', 'Bogey'], ['es-ES', 'Salida', 'Eagle', 'Bogey'], ['it-IT', 'Partenza', 'Eagle', 'Bogey']]) test.describe(`320 × 568, ${loc}`, () => {
  test.use({ viewport: { width: 320, height: 568 }, locale: loc });
  test('le tableau tient à droite d\'une distance à trois chiffres', async ({ page, journal }) => {
    await ouvrirPartie(page, 6, 0, 0); let t = await tab(page); tient(t, 320, 'départ'); expect(t.mot).toBe(depart); expect(t.partie).toBe('+2'); await photo(page, `39-320-${loc}`);
    await aller(page, partie(6, 1, .45).balle); await glisser(page, 340); await page.waitForTimeout(600); await sansNote(page); await page.waitForTimeout(300);
    t = await tab(page); tient(t, 320, 'deuxième coup'); expect(t.mot).toBe(eagle); expect(t.cases).toEqual(['1', '2:c', '3:f', '4:f']);
    sansErreur(journal);
  });
});

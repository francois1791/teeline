// Lot 165 (26 décembre) : trois corrections relevées par le contrôle design dans son tour de la version en ligne (bêta v186).
//  1. Repérage, vue d'ensemble : un numéro touché ouvrait parfois un autre trou (au Phare, le 13 ouvrait le 16 ; sur un écran de 320 points, 6 numéros sur 18).
//     Les zones de toucher (44 points) de deux numéros voisins se recouvrent, et la dernière écrite gagnait. On ouvre maintenant le numéro dont la case est la plus
//     proche du doigt : un doigt posé dans une case ouvre toujours son trou.
//  2. Liste des parcours, sans position (rangée par pays et par région) : les noms de golfs trop longs finissaient par « … » dès 360 points de large (106 sur 364 à 393 points).
//     Un nom long passe maintenant sur deux lignes à toutes les largeurs, et sa ligne grandit avec lui (56 points pour un nom d'une ligne, comme avant). Un ou deux noms très
//     longs en prennent trois selon la largeur (« Berliner Golf & Country Club Motzener See » à 393 points avec la police d'Apple) : ils restent entiers. L'étoile des favoris
//     sortie, la ligne ne change pas de hauteur sous le doigt.
//  3. Tableau de score, pendant la partie : les mots de la ligne du bas (« POUR LE BIRDIE ») passent de 9,5 à 11 points (10,5 avec les cases de 22 points, 10 avec les cases de
//     20 et de 18). Le dessin du tableau, choisi par francois (lot 159), ne change pas : même forme, même hauteur, même largeur à 2 points près (« pour le birdie » sur un par 3 : 113,8 points au lieu de 112 avec la police d'Apple). La forme serrée (moins de 350 points) garde ses mots à 9 points.
import { test, expect, sansErreur, ouvrirParcours, rapide, CHEMIN, versLatLon, trou, gps, reprendre } from '../outils/aide.mjs';
test.use(rapide);

// ───────── 1. Repérage : chaque numéro ouvre son trou ─────────
const cases = page => page.evaluate(() => [...document.querySelectorAll('#rpNums button')].map(b => { const r = b.getBoundingClientRect(); return { n: +b.dataset.n, x: +(r.x + r.width / 2).toFixed(1), y: +(r.y + r.height / 2).toFixed(1) }; }));
// la vue d'ensemble est posée quand l'en-tête ne dit plus de trou, que les numéros sont revenus et qu'ils ne bougent plus depuis six images
async function posee(page) {
  await page.waitForFunction(() => { const N = document.getElementById('rpNums'), B = [...N.querySelectorAll('button')]; if (!B.length || /\d/.test(document.getElementById('rpTa').textContent) || +getComputedStyle(N).opacity < 1) return false;
    const k = B.map(b => b.style.transform).join('|'), pareil = window.__rpK === k; window.__rpK = k; if (!pareil) { window.__rpN = 0; return false; } return ++window.__rpN >= 6; }, null, { polling: 'raf', timeout: 10_000 });
}
async function reperage(page, l, h, golf) {
  await page.setViewportSize({ width: l, height: h }); await ouvrirParcours(page, golf);
  await page.getByRole('button', { name: 'Repérage', exact: true }).first().click(); await expect(page.locator('body')).toHaveClass(/\bexplore\b/); await posee(page);
}
// le trou ouvert se lit dans l'en-tête (« Trou 13 ») ; puis retour à la vue d'ensemble
async function ouvert(page) {
  await expect(page.locator('#rpTa')).toHaveText(/\d/); const n = +(await page.locator('#rpTa').innerText()).match(/\d+/)[0];
  await page.locator('#rpGrid').click(); await posee(page); return n;
}

// sur la version d'avant : au Phare, 6 numéros faux sur 18 à 320 points et 1 à 393 (le 13 ouvrait le 16) ; à Chiberta, 8 à 320 points
for (const [l, h, golf] of [[320, 568, 'phare'], [320, 568, 'chiberta'], [393, 852, 'phare']])
  test(`Repérage ${l} × ${h}, ${golf} : chaque numéro touché ouvre son trou`, async ({ page, journal }) => {
    await reperage(page, l, h, golf); const faux = [];
    for (const { n } of await cases(page)) { const c = (await cases(page)).find(v => v.n === n); await page.touchscreen.tap(c.x, c.y); const o = await ouvert(page); if (o !== n) faux.push(`${n} ouvre ${o}`); }
    expect(faux).toEqual([]); sansErreur(journal);
  });

test('Repérage : le doigt posé au bord d’une case, du côté de sa voisine, ouvre encore cette case', async ({ page, journal }) => {
  await reperage(page, 320, 568, 'phare'); const faux = [], C = await cases(page);
  // pour chaque numéro : le point de sa case (à 8 points du centre au plus) le plus proche du numéro voisin
  const pres = C.map(a => { const v = C.filter(b => b !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; return { n: a.n, v: v.n, d: Math.max(Math.abs(v.x - a.x), Math.abs(v.y - a.y)), dx: Math.max(-8, Math.min(8, v.x - a.x)), dy: Math.max(-8, Math.min(8, v.y - a.y)) }; });
  expect(pres.filter(p => p.d < 44).length, 'au Phare, sur un petit écran, des zones de toucher se recouvrent').toBeGreaterThan(5);
  for (const p of pres.filter(p => p.d < 44)) { const c = (await cases(page)).find(v => v.n === p.n); await page.touchscreen.tap(c.x + p.dx, c.y + p.dy); const o = await ouvert(page); if (o !== p.n) faux.push(`${p.n} (bord du côté du ${p.v}) ouvre ${o}`); }
  expect(faux).toEqual([]); sansErreur(journal);
});

test('Repérage : sans doigt (clavier, VoiceOver), le bouton d’un numéro ouvre son trou', async ({ page, journal }) => {
  await reperage(page, 320, 568, 'phare');
  await page.locator('#rpNums button[data-n="13"]').focus(); await page.keyboard.press('Enter'); expect(await ouvert(page), 'au clavier').toBe(13);
  await page.evaluate(() => document.querySelector('#rpNums button[data-n="2"]').click()); expect(await ouvert(page), 'un clic sans point').toBe(2);
  // la souris (iPad avec un pointeur) : même règle que le doigt
  const c = (await cases(page)).find(v => v.n === 13); await page.mouse.click(c.x, c.y); expect(await ouvert(page), 'à la souris').toBe(13);
  sansErreur(journal);
});

// ───────── 2. Liste des parcours : les noms entiers ─────────
// sans position, la liste est rangée par pays, par région, puis par golf : c'est elle qui montre le nom entier de chaque golf (« Racing Club de France La Boulie »)
async function listeDepliee(browser, l, h) {
  const ctx = await browser.newContext({ ...test.info().project.use, viewport: { width: l, height: h }, permissions: [], geolocation: undefined, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, r => r.abort()); const page = await ctx.newPage(), erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(CHEMIN); await page.locator('#pickList [data-act="all"]').click(); await expect(page.locator('#pickAll .hRow.hPy').first()).toBeVisible();
  for (let i = 0; i < 900; i++) if (!await page.evaluate(() => { const b = document.querySelector('#pickAll .hRow[data-rg][aria-expanded="false"]'); if (b) b.click(); return !!b; })) break; // pays, régions, golfs à plusieurs parcours
  return { ctx, page, erreurs };
}
// chaque ligne de golf ou de parcours : son nom, coupé ou non, sur combien de lignes, la hauteur de la ligne, la marge entre le texte et les traits de la ligne
const lignes = page => page.evaluate(() => [...document.querySelectorAll('#pickAll .hAllT .hRow:not(.hRg)')].filter(r => r.getBoundingClientRect().height > 10).map(r => {
  const b = r.querySelector('.hN>b'), n = r.querySelector('.hN'), q = r.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(b);
  const T = [...rg.getClientRects()], E = [...n.children].map(c => c.getBoundingClientRect()).filter(c => c.height > 0), N = n.getBoundingClientRect();
  return { nom: b.textContent, coupe: b.scrollWidth > b.clientWidth + .5, lignes: new Set(T.map(x => Math.round(x.top))).size, h: +q.height.toFixed(1), parcours: r.classList.contains('hPc'), etoile: r.parentNode.classList.contains('hFw'),
    marge: +Math.min(Math.min(...E.map(c => c.top)) - q.top, q.bottom - Math.max(...E.map(c => c.bottom))).toFixed(1), sort: Math.max(...T.map(x => x.right)) > N.right - 9.5 }; }));

for (const [l, h] of [[393, 852], [390, 844], [375, 667], [430, 932], [320, 568]])
  test(`liste des parcours ${l} × ${h}, tout déplié : aucun nom de golf coupé, deux lignes (trois pour un ou deux noms très longs), la ligne grandit avec le nom`, async ({ browser }) => {
    const { ctx, page, erreurs } = await listeDepliee(browser, l, h);
    try {
      const L = await lignes(page); expect(L.length, 'tous les golfs et leurs parcours sont dépliés').toBeGreaterThan(300);
      expect(L.filter(x => x.coupe).map(x => x.nom), 'aucun nom ne finit par « … »').toEqual([]);
      // vu le 26/12 : à 393 et 320 points sur un vrai Mac, à 390 ici. Plus de deux noms sur trois lignes : la colonne des noms s'est resserrée
      const trois = L.filter(x => x.lignes > 2); expect(trois.length, `deux lignes au plus, sauf un ou deux noms très longs : ${trois.map(x => x.nom).join(', ')}`).toBeLessThanOrEqual(2);
      expect(trois.filter(x => x.lignes > 3 || x.h < 84).map(x => `${x.nom} ${x.lignes} ${x.h}`), 'trois lignes au plus, et la ligne grandit avec elles').toEqual([]);
      expect(L.filter(x => x.sort).map(x => x.nom), 'le nom reste dans sa colonne, à 10 points de celle du téléphone').toEqual([]);
      expect(L.filter(x => x.lignes === 2).length, 'des noms longs sont sur deux lignes').toBeGreaterThan(l > 400 ? 20 : 60);
      expect([...new Set(L.filter(x => x.lignes === 1).map(x => x.h + (x.parcours ? ' parcours' : '')))].sort(), 'un nom d’une ligne garde sa ligne de 56 points (48 pour un parcours)').toEqual(['48 parcours', '56']);
      expect(L.filter(x => x.lignes === 2 && x.h < 68).map(x => x.nom + ' ' + x.h), 'la ligne d’un nom de deux lignes grandit').toEqual([]);
      expect(L.filter(x => x.marge < 6).map(x => x.nom + ' ' + x.marge), 'le texte ne touche jamais les traits de sa ligne').toEqual([]);
      expect(erreurs).toEqual([]);
    } finally { await ctx.close(); }
  });

test('liste des parcours : l’étoile des favoris sortie, la ligne garde sa hauteur et le nom ses lignes ; rentrée, le nom retrouve sa colonne', async ({ browser }) => {
  const { ctx, page, erreurs } = await listeDepliee(browser, 393, 852);
  try {
    const etat = n => page.evaluate(n => { const r = [...document.querySelectorAll('#pickAll .hFw>.hRow')].find(r => r.querySelector('.hN>b').textContent === n), b = r.querySelector('.hN>b'), rg = document.createRange(); rg.selectNodeContents(b);
      return { h: +r.getBoundingClientRect().height.toFixed(1), lignes: new Set([...rg.getClientRects()].map(x => Math.round(x.top))).size, ouverte: r.parentNode.classList.contains('open'), colonne: Math.round(r.querySelector('.hN').getBoundingClientRect().width),
        etoile: +r.parentNode.querySelector('.hFx').getBoundingClientRect().height.toFixed(1), garde: b.style.width || b.style.whiteSpace }; }, n);
    const L = await lignes(page);
    for (const [quoi, nom] of [['deux lignes', L.find(x => x.etoile && x.lignes === 2 && !x.parcours).nom], ['une ligne', L.find(x => x.etoile && x.lignes === 1 && !x.parcours && x.nom.length > 16).nom]]) { // une ligne qui porte l'étoile : un golf d'un seul parcours
      const ligne = page.locator('#pickAll .hFw>.hRow').filter({ has: page.locator('.hN>b', { hasText: new RegExp('^' + nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).first();
      await ligne.evaluate(e => e.scrollIntoView({ block: 'center' })); const avant = await etat(nom), b = await ligne.boundingBox(), y = b.y + b.height / 2, vues = new Set();
      expect(avant.lignes, quoi).toBe(quoi === 'deux lignes' ? 2 : 1);
      // le doigt glisse vers la gauche : à chaque pas, la ligne garde sa hauteur
      await page.mouse.move(b.x + b.width - 60, y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(b.x + b.width - 60 - i * 8, y); const e = await etat(nom); vues.add(e.h + '/' + e.lignes); }
      await page.mouse.up(); const sortie = await etat(nom);
      expect([...vues], `${quoi} : sous le doigt, ni la hauteur ni le nombre de lignes ne changent`).toEqual([avant.h + '/' + avant.lignes]);
      expect(sortie, `${quoi} : l’étoile est sortie, la ligne s’est resserrée de 56 points sans changer de hauteur`).toMatchObject({ ouverte: true, h: avant.h, lignes: avant.lignes, colonne: avant.colonne - 56 });
      expect(Math.abs(sortie.etoile - (avant.h - 1)), `${quoi} : l’étoile prend toute la hauteur de la ligne`).toBeLessThan(.2);
      // un toucher sur la ligne rentre l'étoile (le premier clic après le geste est avalé par le geste lui-même)
      await page.mouse.click(b.x + 40, y); if ((await etat(nom)).ouverte) await page.mouse.click(b.x + 40, y);
      expect(await etat(nom), `${quoi} : l’étoile rentrée, tout revient`).toEqual({ ...avant, garde: '' });
    }
    expect(erreurs).toEqual([]);
  } finally { await ctx.close(); }
});

// ───────── 3. Tableau de score : des mots plus grands dans le même tableau ─────────
// Une partie du Phare en cours, rangée dans le téléphone (comme dans 39-tableau-score) : les trous d'avant finis, puis k coups au trou n, la balle à « part » du chemin
function partie(n, k, part, finis = { 1: 6, 2: 3, 3: 4, 4: 5, 5: 4 }) { // par 5 3 5 4 3 : +1, +1, Par, +1, +2
  const L = m => trou('phare', m).p, long = m => L(m).slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - L(m)[i][0], q[1] - L(m)[i][1]), 0);
  const sur = (m, d) => { const p = L(m); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], e = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (d <= e || i === p.length - 1) { const t = Math.max(0, Math.min(1, d / e)); return [+(a[0] + (b[0] - a[0]) * t).toFixed(1), +(a[1] + (b[1] - a[1]) * t).toFixed(1)]; } d -= e; } return p.at(-1); };
  const shots = {}, strokes = {}, done = {};
  for (let m = 1; m < n; m++) { const c = finis[m], l = []; for (let i = 1; i < c; i++) l.push([...sur(m, long(m) * Math.min(.97, i / (c - 1.6))), '', null, 0]); l.push([...L(m).at(-1), '', null, 0]); shots[m] = l; strokes[m] = c; done[m] = true; }
  const ou = long(n) * part; shots[n] = Array.from({ length: k }, (_, j) => [...sur(n, ou * (j + 1) / k), '', null, 0]); if (k) strokes[n] = k;
  return { G: { start: 1, i: n - 1, strokes, shots, done, tee: 'yellow', id: '11111111-2222-4333-8444-555555555555', col: '#2b2a26' }, balle: sur(n, ou) };
}
async function ouvrirPartie(page, n, k, part) {
  const { G, balle } = partie(n, k, part);
  await page.addInitScript(g => { try { if (!sessionStorage.getItem('pose')) { sessionStorage.setItem('pose', '1'); localStorage.setItem('tee.aideCoup', '{"m":9,"f":9}'); g.t0 = Date.now() - 4200000; g.vu = Date.now(); localStorage.setItem('golfPhare.partie.v1', JSON.stringify(g)); } } catch (e) {} }, G);
  await page.context().setGeolocation({ ...versLatLon('phare', balle), accuracy: 4 });
  await page.goto(`${CHEMIN}?golf=phare`); await reprendre(page); await gps(page, versLatLon('phare', [balle[0] + .2, balle[1]]));
  await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/, { timeout: 15000 }); await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 9000 });
}
// le tableau tel qu'on le voit : sa forme, sa taille, le mot du bas et sa taille d'écriture, la case du score de la partie, ce qui serait coupé
const tableau = page => page.evaluate(() => { const B = document.getElementById('remB'), vis = e => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0, b = B.getBoundingClientRect();
  const mot = [...B.querySelectorAll('.r2 .ml,.r2 .mc')].find(vis), t = [...B.querySelectorAll('.t,.t2')].find(vis), v = document.getElementById('remV').getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(mot);
  const m = mot.getBoundingClientRect(), tx = rg.getBoundingClientRect(), cs = getComputedStyle(mot);
  return { vu: vis(B), forme: B.className, large: +b.width.toFixed(1), haut: +b.height.toFixed(1), mot: mot.textContent, taille: cs.fontSize, score: t.textContent, tailleScore: getComputedStyle(t).fontSize, caseScore: +t.getBoundingClientRect().width.toFixed(1),
    cases: [...B.querySelectorAll('.r1 i:not(.v)')].map(i => +i.getBoundingClientRect().width.toFixed(1)), jeu: Math.round(b.left - v.right),
    sort: tx.right > m.right - parseFloat(cs.paddingRight) + .6 || tx.left < m.left + parseFloat(cs.paddingLeft) - .6, coupe: [...B.querySelectorAll('.r1 i,.t,.r2>span')].filter(vis).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) }; });
// La largeur du même tableau avec l'écriture d'avant le lot (9,5 points, lettres écartées), mesurée dans la même page : elle dépend de la police, un nombre écrit ici ne vaudrait que
// pour une machine. À 375 points, avec la police d'Apple, « pour le birdie » poussait déjà le tableau d'un par 3 avant le lot (106,7 points d'après le calcul, 104,9 maintenant).
const AVANT = `#remB .r2{font:600 9.5px/1 var(--sf);letter-spacing:.11em}#remB .r2>span{padding:6px 8px}#remB.t1 .r2{font-size:9.5px;letter-spacing:.1em}#remB.t1 .r2>span{padding:6px 7px}
#remB.t2 .r2,#remB.t3 .r2,#remB.t4 .r2{font-size:9px;letter-spacing:.08em}#remB.t2 .r2>span,#remB.t3 .r2>span,#remB.t4 .r2>span{padding:5px 6px}#remB.s1 .r2>.t2{padding:4px 6px;font-size:11px;letter-spacing:0}`;
async function largeurAvant(page) { const s = await page.addStyleTag({ content: AVANT }); try { return await page.evaluate(() => +document.getElementById('remB').getBoundingClientRect().width.toFixed(1)); } finally { await s.evaluate(e => e.remove()); } }
const JEU = 2; // 1,8 point de plus au pire sur un vrai Mac (par 3, un coup, 393 points)
const pareil = (t, avant, haut, quoi) => { expect(t.vu, `${quoi} : le tableau est affiché`).toBe(true); expect(t.large, `${quoi} : pas plus large qu’avant le lot (${avant}), à ${JEU} points près`).toBeLessThanOrEqual(avant + JEU);
  expect(t.haut, `${quoi} : même hauteur qu’avant`).toBe(haut); expect(t.sort, `${quoi} : le mot tient entre ses marges`).toBe(false); expect(t.coupe, `${quoi} : rien de coupé`).toEqual([]); expect(t.jeu, `${quoi} : il ne touche pas la distance`).toBeGreaterThanOrEqual(8); };

test.describe('tableau de score', () => {
  // un par 3 après un coup : « pour le birdie », le mot le plus long pour le tableau le plus étroit (trois cases)
  for (const [l, h, forme, taille, casesDe, haut] of [[393, 852, '', '11px', 24, 48.5], [375, 667, 't1', '10.5px', 22, 46.5]])
    test(`${l} × ${h} : « pour le birdie » à ${taille}, dans le tableau d’un par 3 qui ne grandit pas`, async ({ page, journal }) => {
      await page.setViewportSize({ width: l, height: h }); await ouvrirPartie(page, 2, 1, .5); const t = await tableau(page);
      expect(t).toMatchObject({ forme, mot: 'pour le birdie', taille, score: '+1', cases: [casesDe, casesDe, casesDe] }); pareil(t, await largeurAvant(page), haut, 'par 3, un coup');
      // la case du score de la partie prend la place qui reste : 38 points (34 avec les cases de 22), un peu plus quand le mot du bas dépasse avec la police d'Apple
      expect(t.caseScore, 'le mot du bas ne pousse pas la case du score de la partie, à 3 points près').toBeLessThanOrEqual((forme ? 34 : 38) + 3); expect(t.caseScore).toBeGreaterThanOrEqual(forme ? 34 : 38);
      sansErreur(journal);
    });
  for (const [loc, mot] of [['en-GB', 'for birdie'], ['de-DE', 'zum Birdie'], ['es-ES', 'para birdie'], ['it-IT', 'per il birdie']]) test.describe(loc, () => {
    test.use({ locale: loc });
    test(`393 × 852, ${loc} : « ${mot} » à 11 points, même tableau`, async ({ page, journal }) => {
      await page.setViewportSize({ width: 393, height: 852 }); await ouvrirPartie(page, 2, 1, .5); const t = await tableau(page);
      expect(t).toMatchObject({ forme: '', mot, taille: '11px', caseScore: 38 }); pareil(t, await largeurAvant(page), 48.5, loc); sansErreur(journal);
    });
  });
  test('393 × 852, par 5 : « pour l’albatros » à 11 points, le tableau garde ses cinq cases de 24 points', async ({ page, journal }) => {
    await page.setViewportSize({ width: 393, height: 852 }); await ouvrirPartie(page, 1, 1, .5); const t = await tableau(page);
    expect(t).toMatchObject({ forme: '', mot: 'pour l’albatros', taille: '11px', score: '—', cases: [24, 24, 24, 24, 24], caseScore: 38 }); pareil(t, await largeurAvant(page), 48.5, 'par 5, un coup'); sansErreur(journal);
  });
  test('375 × 667, par dépassé loin du drapeau : le tableau se resserre comme avant (cases de 20 points), ses mots sont à 10 points', async ({ page, journal }) => {
    await page.setViewportSize({ width: 375, height: 667 }); await ouvrirPartie(page, 1, 5, .5); const t = await tableau(page);
    expect(t).toMatchObject({ forme: 't2', mot: 'pour le bogey', taille: '10px', cases: [20, 20, 20, 20, 20, 20] }); pareil(t, await largeurAvant(page), 42, 'par 5, cinq coups'); sansErreur(journal);
  });
  test('320 × 568 : la forme serrée garde ses mots à 9 points, et le score de la partie à 11', async ({ page, journal }) => {
    await page.setViewportSize({ width: 320, height: 568 }); await ouvrirPartie(page, 2, 1, .5); const t = await tableau(page);
    expect(t).toMatchObject({ forme: 't3 m1 s1', mot: 'Birdie', taille: '9px', score: '+1', tailleScore: '11px' }); expect(t.vu).toBe(true); expect(t.coupe).toEqual([]); expect(t.haut).toBe(42); sansErreur(journal);
  });
});

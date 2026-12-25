// Lot 151 : ce que le recontrôle « œil neuf » et le contrôle design ont trouvé sur la bêta 168.
// La carte se touche à des endroits précis (pied du drapeau, point d'un coup) : leurs places à l'écran sont lues dans la scène 3D de l'app.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, rapide, CHEMIN, GOLFS, ouvrirAccueil, ouvrirParcours, demarrerPartie, etatPartie, gps, versLatLon, marche, espionGps, coup, dansLeTrou, drapeau, jouerTrou, trou, reprendre } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
const ID = 'phare', cle = `${GOLFS[ID].cle}.partie.v1`;
// trou 1 du Phare : trois coups, le dernier à 4,7 m du trou (la disposition du contrôle design), puis la balle dans le trou
const COUPS = [[262.6, -21.6], [384.5, -88.7], [461.0, -141.5]];

// --- la scène 3D : l'app ne la montre pas, on la lit au passage de son dessin ---
async function espionScene(page) {
  await page.evaluate(async () => {
    if (window.__sc) return; const T = await import('/vendor/three.module.min.js'); window.__sc = { cam: null, sp: new Set() };
    const o = T.Object3D.prototype.updateMatrixWorld;
    T.Object3D.prototype.updateMatrixWorld = function (f) { if (this.isSprite) window.__sc.sp.add(this); if (this.isPerspectiveCamera) window.__sc.cam = this; return o.call(this, f); };
  });
  await page.waitForTimeout(400);
}
// F : le pied du drapeau ; fanion : le milieu de son tissu ; M : le point de chaque coup, dans l'ordre. En points d'écran.
async function reperes(page) {
  const R = await page.evaluate(async () => {
    const T = await import('/vendor/three.module.min.js'), S = window.__sc, cam = S.cam, cv = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], r = cv.getBoundingClientRect();
    const hh = cam.view && cam.view.enabled ? cam.view.height : r.height, v = new T.Vector3(), out = [];
    for (const s of S.sp) { let vis = true, root = s; for (let o = s; o; o = o.parent) { if (!o.visible) vis = false; root = o; } if (!vis || !root.isScene) continue;
      s.getWorldPosition(v); v.project(cam); out.push({ x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * hh, sy: s.scale.y, i: s.userData.i }); }
    return { hh, w: r.width, p0: cam.projectionMatrix.elements[0], p5: cam.projectionMatrix.elements[5], sprites: out };
  });
  const F = R.sprites.find(s => Math.abs(s.sy - .0943) < 2e-4), M = R.sprites.filter(s => s.i != null).sort((a, b) => a.i - b.i); // .0943 : la hauteur du dessin du drapeau
  expect(F, 'le drapeau est dans la scène').toBeTruthy();
  return { F, M, fanion: [F.x + .0142 * R.p0 * R.w / 2, F.y - .0631 * R.p5 * R.hh / 2] }; // du pied au tissu : les mêmes chiffres que pickShot()
}
// un toucher sur la carte : le panneau ouvert (son titre), ou le message affiché
async function touche(page, x, y) {
  await page.mouse.click(x, y); await page.waitForTimeout(300);
  return page.evaluate(() => { const b = document.getElementById('shotBar'), t = document.getElementById('toast'), vu = e => !e.hidden && !e.classList.contains('out');
    return { sel: vu(b) ? document.getElementById('shotT').textContent.trim() : null, toast: vu(t) ? document.getElementById('toastT').textContent.trim() : null }; });
}
async function ferme(page, r) {
  if (await page.locator('#shotX').isVisible()) { await page.locator('#shotX').click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(350); }
  if (r && r.toast) { await page.evaluate(() => { const t = document.getElementById('toast'); if (!t.hidden) window.teeEfface(t); }); await page.waitForTimeout(250); }
}
async function essai(page, x, y) { const r = await touche(page, x, y); await ferme(page, r); return r; }
// deux doigts qui s'écartent autour d'un point (le navigateur d'essai n'a pas d'autre moyen)
async function pince(page, cx, cy, d0, d1) {
  const cdp = await page.context().newCDPSession(page), tp = d => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(d0) });
  for (let i = 1; i <= 14; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d0 + (d1 - d0) * i / 14) }); await page.waitForTimeout(30); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(1200); await cdp.detach();
}
async function trouFini(page, coups = COUPS) {
  await ouvrirParcours(page, ID); await demarrerPartie(page); await page.waitForTimeout(2500); await espionScene(page);
  for (const p of coups) { await gps(page, versLatLon(ID, p)); await coup(page); }
  await gps(page, versLatLon(ID, drapeau(ID, 1))); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/, { timeout: 8000 }); await dansLeTrou(page);
  await page.waitForTimeout(9000); // les 8 secondes de « Annuler »
}
const auTrou = r => /^Balle dans le trou/.test(r.sel || '');

test('trou fini : le drapeau ouvre « Balle dans le trou » même avec un coup à 5 m, et le panneau ajoute un coup oublié', async ({ page, journal }) => {
  test.setTimeout(240_000); await trouFini(page);
  const { F, M, fanion } = await reperes(page), m3 = M[2];
  expect(auTrou(await essai(page, F.x, F.y)), 'le pied du drapeau').toBe(true);
  expect(auTrou(await essai(page, (F.x + fanion[0]) / 2, (F.y + fanion[1]) / 2)), 'le mât').toBe(true);
  expect(auTrou(await essai(page, fanion[0], fanion[1])), 'le fanion').toBe(true);
  expect((await essai(page, m3.x - 3, m3.y + 4)).sel || '', 'le point du coup 3').toMatch(/^Coup 3/);
  expect((await essai(page, m3.x + 15, m3.y + 6)).sel || '', 'le numéro du coup 3').toMatch(/^Coup 3/);
  // loin de tout repère : la carte propose d'ajouter un coup ; le vide à droite d'un numéro ne choisit plus ce coup
  expect((await essai(page, (M[0].x + M[1].x) / 2 + 40, (M[0].y + M[1].y) / 2)).toast || '').toMatch(/Il manque un coup ici/);
  expect((await essai(page, M[0].x + 14, M[0].y)).sel || '', 'le numéro du coup 1').toMatch(/^Coup 1/);
  expect((await essai(page, M[0].x + 62, M[0].y)).sel, 'le vide à droite du numéro 1').toBeNull();
  // le panneau du drapeau : « Ajouter un coup » à la place de « Déplacer », sur la ligne de « Supprimer »
  expect(auTrou(await touche(page, fanion[0], fanion[1]))).toBe(true); await page.waitForTimeout(400);
  const a = await page.locator('#shotAdd').boundingBox(), d = await page.locator('#shotDel').boundingBox();
  await expect(page.locator('#shotAdd')).toHaveText('Ajouter un coup'); await expect(page.locator('#shotMove')).toBeHidden();
  expect(Math.abs(a.y - d.y)).toBeLessThan(1); expect(a.height).toBeGreaterThanOrEqual(44); expect(a.x + a.width).toBeLessThanOrEqual(d.x);
  const av = await etatPartie(page, ID); await page.locator('#shotAdd').click(); await page.waitForTimeout(900);
  const g = await etatPartie(page, ID), f = g.shots[1].at(-1), nv = g.shots[1][3];
  expect(g.shots[1].length).toBe(5); expect(g.strokes[1]).toBe(5); expect(!!g.done[1], 'le trou reste fini').toBe(true);
  expect(Math.hypot(nv[0] - f[0], nv[1] - f[1]), 'le coup ajouté est à un mètre du trou').toBeCloseTo(1, 0);
  expect(nv[4] > av.shots[1][2][4] && nv[4] < f[4], 'son heure est entre celles de ses voisins').toBe(true);
  await expect(page.locator('#toastT')).toHaveText('Coup ajouté'); await expect(page.locator('#shotBar')).toBeHidden();
  await page.locator('#toastB').click(); await page.waitForTimeout(700); const g2 = await etatPartie(page, ID);
  expect(g2.shots[1].length, '« Annuler » retire le coup ajouté').toBe(4); expect(!!g2.done[1]).toBe(true); sansErreur(journal);
});

test('la carte agrandie à deux doigts le reste quand le panneau d\'un coup se ferme', async ({ page, journal }) => {
  test.skip(test.info().project.name === 'webkit', 'deux doigts simulés (CDP) : seulement dans Chromium');
  test.setTimeout(240_000); await trouFini(page);
  const R0 = await reperes(page), ec = R => Math.hypot(R.M[0].x - R.M[1].x, R.M[0].y - R.M[1].y);
  // sans zoom : un coup choisi puis fermé, la carte revient à la même place
  await touche(page, R0.M[0].x, R0.M[0].y); await page.waitForTimeout(500); await ferme(page); await page.waitForTimeout(500); const R2 = await reperes(page);
  expect(Math.abs(R2.M[0].y - R0.M[0].y)).toBeLessThan(1.5); expect(Math.abs(ec(R2) - ec(R0))).toBeLessThan(1);
  await pince(page, R0.F.x, R0.F.y, 40, 200); const Z0 = await reperes(page); expect(ec(Z0), 'la carte est agrandie').toBeGreaterThan(ec(R0) * 1.5);
  const r = await touche(page, Z0.M[2].x, Z0.M[2].y); expect(r.sel || '').toMatch(/^Coup 3/); await page.waitForTimeout(500); await ferme(page); await page.waitForTimeout(600); const Z2 = await reperes(page);
  expect(Math.abs(ec(Z2) - ec(Z0)), 'le zoom est gardé').toBeLessThan(1.5); expect(Math.hypot(Z2.F.x - Z0.F.x, Z2.F.y - Z0.F.y), 'la carte revient à sa place').toBeLessThan(2);
  // agrandie, le drapeau et le coup à 4,7 m se touchent chacun
  expect(auTrou(await essai(page, Z2.F.x, Z2.F.y)), 'le pied du drapeau').toBe(true);
  const Z3 = await reperes(page); expect((await essai(page, Z3.M[2].x, Z3.M[2].y)).sel || '').toMatch(/^Coup 3/); sansErreur(journal);
});

for (const [l, mot] of [['de', 'Hinzufügen'], ['fr', 'Ajouter un coup']]) test(`320 points, ${l} : « ${mot} » tient sur une ligne à côté de « Supprimer »`, async ({ page, journal }) => {
  test.setTimeout(200_000); await page.setViewportSize({ width: 320, height: 568 }); await page.addInitScript(l => localStorage.setItem('tee.langue', l), l); await trouFini(page);
  const { fanion } = await reperes(page); await touche(page, fanion[0], fanion[1]); await page.waitForTimeout(450); await expect(page.locator('#shotAdd')).toHaveText(mot);
  const m = await page.locator('#shotAdd').evaluate(e => { const s = document.createRange(); s.selectNodeContents(e); const b = s.getBoundingClientRect(), r = e.getBoundingClientRect(); return { g: b.left - r.left, d: r.right - b.right, haut: b.height, deborde: e.scrollWidth > e.clientWidth + 1 }; });
  expect(m.deborde).toBe(false); expect(m.g, 'marge à gauche du texte').toBeGreaterThanOrEqual(6); expect(m.d, 'marge à droite').toBeGreaterThanOrEqual(6); expect(m.haut, 'une seule ligne').toBeLessThan(30);
  const d = await page.locator('#shotDel').boundingBox(); expect(d.x + d.width).toBeLessThanOrEqual(320);
  await page.locator('#shotAdd').click(); await page.waitForTimeout(900); expect((await etatPartie(page, ID)).strokes[1]).toBe(5); sansErreur(journal);
});

test('partie revue : le drapeau s\'ouvre, mais rien ne s\'ajoute, ne se déplace ni ne se supprime', async ({ page, journal }) => {
  test.setTimeout(120_000); const ll = p => { const v = versLatLon(ID, p); return { lat: v.latitude, lon: v.longitude }; };
  const coups = COUPS.map((p, k) => ({ trou: 1, numero: k + 1, genre: 'coup', ...ll(p), club: null })); coups.push({ trou: 1, numero: 4, genre: 'trou', ...ll(drapeau(ID, 1)), club: null });
  await page.addInitScript(r => localStorage.setItem('tee.revoir', JSON.stringify(r)), { id: 'rev-151', parcours: ID, depart: 'yellow', trou_debut: 1, debut: new Date(Date.now() - 864e5).toISOString(), coups });
  await page.goto(`${CHEMIN}?golf=${ID}&revoir=rev-151&trou=1`); await page.waitForFunction(() => document.body.classList.contains('review'), null, { timeout: 60_000 }); await page.waitForTimeout(3500); await espionScene(page);
  const R = await reperes(page), r = await touche(page, R.F.x, R.F.y - 14); await page.waitForTimeout(400); expect(auTrou(r)).toBe(true);
  for (const s of ['#shotAdd', '#shotMove', '#shotDel']) await expect(page.locator(s), s + ' sur le drapeau').toBeHidden(); await ferme(page);
  const c = await touche(page, R.M[0].x, R.M[0].y); await page.waitForTimeout(400); expect(c.sel || '').toMatch(/^Coup 1/);
  for (const s of ['#shotMove', '#shotDel']) await expect(page.locator(s), s + ' sur un coup').toBeHidden(); await ferme(page);
  expect((await touche(page, R.M[0].x + 80, R.M[0].y - 40)).toast, 'la carte vide ne propose rien').toBeNull(); sansErreur(journal);
});

test('GPS perdu : le coup marqué sans signal le dit, et plus rien une fois le signal revenu', async ({ page, journal }) => {
  test.setTimeout(200_000); const pas = marche(ID, 1, 6);
  await espionGps(page); await ouvrirParcours(page, ID); await demarrerPartie(page); await page.waitForTimeout(2500); await gps(page, versLatLon(ID, pas[2])); await page.waitForTimeout(1800);
  await page.evaluate(() => window.__teeErreurGps.forEach(f => f({ code: 2, message: 'perdu', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }))); await page.waitForTimeout(1800);
  await coup(page); await page.waitForTimeout(500);
  expect((await page.locator('#toastT').innerText()).replace(/[\u00a0\u202f]/g, ' ')).toBe('GPS perdu : le coup est noté à ta dernière position. Touche-le sur la carte pour le déplacer.');
  expect((await etatPartie(page, ID)).shots[1].length, 'le coup est noté quand même').toBe(1);
  await page.waitForTimeout(5600); await gps(page, versLatLon(ID, pas[3])); await page.waitForTimeout(1800); await coup(page); await page.waitForTimeout(500);
  await expect(page.locator('#toast')).toBeHidden(); sansErreur(journal);
});

// --- les parties gardées dans le téléphone ---
function partie({ faits = 8, coups = 3, owner = null, t0 = Date.now() - 3 * 3600e3 } = {}) {
  const g = { start: 1, nb: 9, i: Math.min(faits, 8), strokes: {}, shots: {}, done: {}, tee: 'yellow', id: randomUUID(), owner, t0, vu: Date.now() - 6e4, col: '#3ba7ff' };
  for (let n = 1; n <= faits; n++) { const P = trou(ID, n).p, a = P[0], b = P.at(-1); g.done[n] = true; g.strokes[n] = coups; g.shots[n] = Array.from({ length: coups }, (_, k) => [a[0] + (b[0] - a[0]) * (k + 1) / coups, a[1] + (b[1] - a[1]) * (k + 1) / coups, '', null, t0 + n * 6e5 + k * 1e5]); }
  return g;
}
const poser = (page, g) => page.addInitScript(([k, g]) => { if (!sessionStorage.getItem('pose')) { localStorage.setItem(k, JSON.stringify(g)); sessionStorage.setItem('pose', '1'); } }, [cle, g]);
const copies = page => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('tee.invite.finies') || '{}')).length);

test('compte supprimé : la partie finie rendue au téléphone garde sa durée, et se revoit encore 24 heures', async ({ page, journal }) => {
  test.setTimeout(240_000); const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('adieu-151@test.invalid', { pseudo: 'Adieu' });
  const g = partie({ faits: 9, owner: moi, t0: Date.now() - 30 * 3600e3 }); g.fin = g.t0 + 2 * 3600e3; // finie il y a 28 heures, jouée en 2 heures
  await poser(page, g); await faux.brancher(page); await connecter(page, user); await ouvrirAccueil(page); await page.waitForTimeout(2500);
  await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#acc')).toBeVisible(); await page.waitForTimeout(1200); await page.locator('#accMoi').click(); await page.waitForTimeout(1200); await page.locator('#accDel').click(); await page.waitForTimeout(1200);
  await page.locator('#accDelTx').fill('supprimer'); await page.locator('#accDelOk').click(); await expect(page.locator('.accMsg')).toBeVisible({ timeout: 20_000 });
  await page.addInitScript(() => localStorage.removeItem('tee.test.session')); // sinon le banc reconnecte le compte supprimé à chaque page
  const e = await etatPartie(page, ID); expect(e.owner).toBeNull(); expect(e.fin - e.t0, 'la durée de la partie n\'a pas bougé').toBe(2 * 3600e3); expect(Date.now() - e.rendu).toBeLessThan(60e3);
  await page.locator('#accX').click(); await page.waitForTimeout(3000);
  const rv = page.getByRole('button', { name: /Revoir la partie/ }); await expect(rv.first(), 'finie il y a 28 heures, rendue à l\'instant').toBeVisible(); await rv.first().click();
  await expect(page.locator('#sheet')).toBeVisible({ timeout: 60_000 }); await expect(page.locator('#shSt')).toContainText(/Temps\s*2:00/i);
  for (const [h, la] of [[23, true], [25, false]]) { // 23 heures après la suppression : encore là ; 25 heures : partie
    await page.evaluate(([k, h]) => { const g = JSON.parse(localStorage.getItem(k)); g.rendu = Date.now() - h * 3600e3; g.vu = g.rendu; localStorage.setItem(k, JSON.stringify(g)); }, [cle, h]);
    await page.goto(CHEMIN); await expect(page.locator('#pickList .hL').first()).toBeVisible(); await page.waitForTimeout(2500);
    expect(await page.getByRole('button', { name: /Revoir la partie/ }).count() > 0, `« Revoir » ${h} heures après`).toBe(la); }
  sansErreur(journal);
});

test('sans compte : dernier trou fini, « Annuler », puis un compte créé : aucune partie ne part', async ({ page, journal }) => {
  test.setTimeout(300_000); const faux = await fauxSupabase(); await faux.brancher(page);
  await poser(page, partie()); await ouvrirParcours(page, ID); await reprendre(page); await page.waitForTimeout(2500); await jouerTrou(page, ID, 9); await page.waitForTimeout(500);
  expect(await copies(page), 'partie finie : une copie est gardée pour un futur compte').toBe(1);
  await page.locator('#toastB').click(); await page.waitForTimeout(900); const g = await etatPartie(page, ID);
  expect(!!g.fin, 'la partie n\'est plus finie').toBe(false); expect(await copies(page), 'la copie est partie').toBe(0);
  await page.goto(CHEMIN); await expect(page.locator('#pickList .hL').first()).toBeVisible(); await page.waitForTimeout(3000);
  await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#acc')).toBeVisible(); await page.waitForTimeout(1200);
  const ml = page.locator('#accMl'); if (await ml.isHidden()) { await page.locator('#accIn').click().catch(() => {}); await page.waitForTimeout(900); }
  await ml.click(); await page.locator('#accMail').fill('tard-151@test.invalid'); await page.locator('#accSend').click(); await page.locator('#accCode').fill('123456'); await page.waitForTimeout(9000);
  expect((await faux.sql(`select id from public.parties`)).length, 'aucune partie envoyée').toBe(0); sansErreur(journal);
});

test('« Écris-nous » : « Copier l\'adresse » dit que c\'est fait, puis la fenêtre se ferme', async ({ page, context, journal }) => {
  test.skip(test.info().project.name === 'webkit', 'autorisation du presse-papiers : seulement dans Chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ouvrirAccueil(page); await page.waitForTimeout(1200); await page.locator('#pickList [data-act="all"]').click(); const q = page.getByRole('searchbox', { name: 'Chercher un parcours' }); await expect(q).toBeVisible(); await page.waitForTimeout(900);
  await q.fill('zzzz'); await page.waitForTimeout(600); await page.locator('.hAsk').click(); await expect(page.locator('#cfm')).toBeVisible({ timeout: 8000 }); await page.waitForTimeout(500);
  const ouvert = () => page.evaluate(() => { const c = document.getElementById('cfm'); return !c.hidden && !c.classList.contains('out'); });
  await page.locator('#cfmOk').click(); await page.waitForTimeout(350); expect(await ouvert(), 'la fenêtre reste un instant').toBe(true); await expect(page.locator('#cfmOk')).toHaveText('Adresse copiée');
  await page.waitForTimeout(1500); expect(await ouvert(), 'puis se ferme').toBe(false); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('contact@teeline.eu');
  await page.locator('.hAsk').click(); await expect(page.locator('#cfm')).toBeVisible({ timeout: 8000 }); await expect(page.locator('#cfmOk'), 'rouverte, elle a retrouvé son bouton').toHaveText('Copier l’adresse'); sansErreur(journal);
});

for (const [w, h] of [[390, 664], [320, 568]]) test(`écran de départ, ${w} points : « 9 trous » se touche sur 44 points, la légende ouvre toujours les sources`, async ({ page, journal }) => {
  await page.setViewportSize({ width: w, height: h }); await ouvrirParcours(page, ID); await page.waitForTimeout(1500);
  const B = await page.evaluate(() => [...document.querySelectorAll('#mTab .iSeg button')].map(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2; let n = 0;
    for (let y = r.top - 12; y <= r.bottom + 12; y++) { const e = document.elementFromPoint(x, y); if (e && (e === b || b.contains(e))) n++; } return { texte: b.innerText.trim(), haut: n }; }));
  expect(B.length).toBeGreaterThan(1); for (const b of B) expect(b.haut, b.texte).toBeGreaterThanOrEqual(44);
  await page.locator('#menu .cred').click({ position: { x: 20, y: 8 } }); await expect(page.locator('#srcSh')).toBeVisible(); sansErreur(journal);
});

test('recherche : trois lettres au milieu d\'un nom étranger ne ramènent plus toute une région', async ({ page, journal }) => {
  await ouvrirAccueil(page); await page.waitForTimeout(1200); await page.locator('#pickList [data-act="all"]').click(); const q = page.getByRole('searchbox', { name: 'Chercher un parcours' }), L = page.locator('.hAllT .hRow');
  const cherche = async m => { await q.fill(m); await page.waitForTimeout(600); return (await L.allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()); };
  const chi = await cherche('chi'); expect(chi.some(t => /Chiberta/i.test(t)), '« chi » trouve Chiberta').toBe(true); expect(chi.some(t => /Le Phare/i.test(t)), '« chi » n\'est qu\'au milieu de « paesi baschi »').toBe(false);
  expect((await cherche('baschi')).some(t => /Le Phare/i.test(t)), '« baschi », début d\'un mot, trouve le Pays basque').toBe(true);
  const allemands = await cherche('germany'), land = new Set(await cherche('land')); expect(allemands.length).toBeGreaterThan(5);
  expect(allemands.some(t => !land.has(t)), '« land » ne ramène plus toute l\'Allemagne (« deutschland »)').toBe(true); sansErreur(journal);
});

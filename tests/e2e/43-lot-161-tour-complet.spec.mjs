// Lot 161 (26 décembre) : les corrections du tour complet « œil neuf » (T1 à T11 du rapport ; T12 était déjà corrigé par le lot 155).
// T1  : une partie EN COURS lancée sans compte passe au compte qui entre (avant : elle était effacée du téléphone, sans un mot).
// T2  : au club-house (« hors du golf »), le glissé à gauche sans aucun coup n'écrit plus « Trou en un ».
// T3  : la ligne « Sans compte, cette partie s'efface au bout de 24 heures. » et son bouton « La garder » se lisent aussi pendant la partie,
//       sous le tableau (réserve du contrôle design : au-dessus, elle poussait les trous 10 à 18 hors du petit iPhone).
// T4  : « Se déconnecter » retire du téléphone les parties FINIES du membre (elles sont sur le serveur).
// T5  : « Pars ou mieux d'affilée » (le compte n'a pas changé : il comptait déjà les birdies).
// T6  : « Fairway » dit le même chiffre dans « Jeu » et dans « Départs » (83 %, plus 84).
// T7  : VoiceOver dit « 1 mètre », « 2 mètres » (cinq langues, et les yards).
// T8  : « 1er coup noté » est annoncé à VoiceOver.
// T9  : la carte de score : un bouton nommé par trou (« Trou 3, Par 5, 5 coups »), le total nommé.
// T10 : le texte d'aide du champ de recherche se lit (contraste 4,5 au moins).
// T11 : la phrase « Ta partie sera gardée » tient après un rechargement de la page.
// Rien ne sort du banc : faux Supabase (base locale), adresses en .invalid, code 123456.
import { randomUUID } from 'node:crypto';
import { test, expect, rapide, CHEMIN, GOLFS, donnees, versLatLon, distanceVraie, marche, drapeau, trou, gps, coup, dansLeTrou, glisser, ouvrirParcours, demarrerPartie, etatPartie, menuPartie, reprendre, sansBulleAuto, sansErreur } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);

const ID = 'phare', D = donnees(ID), P = marche(ID, 1, 9), PIN = drapeau(ID, 1), CLUB = { latitude: 43.49178, longitude: -1.54502 };
const cle = id => `${GOLFS[id].cle}.partie.v1`;
const aller = (page, p) => gps(page, versLatLon(ID, p));
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom });
const parties = (faux, joueur) => faux.sql('select id, total, trous, fin from public.parties where joueur = $1', [joueur]);
const joueur = async (faux, adresse) => (await faux.sql('select id from auth.users where email = $1', [adresse]))[0].id;
// le code reçu « par e-mail », depuis la page « Devenir membre » ou « Se connecter » déjà ouverte
async function code(page, adresse) {
  await page.locator('#accMl').click(); await page.locator('#accMail').fill(adresse); await page.locator('#accSend').click(); await page.locator('#accCode').fill('123456');
  await expect(page.locator('#accMoi')).toContainText('Profil');
}
// une partie sans compte, deux coups au trou 1
async function deuxCoups(page, o = { trous: 9 }) {
  await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, o);
  await aller(page, P[3]); await coup(page); await aller(page, P[5]); await coup(page);
  const g = await etatPartie(page, ID); expect(g.owner ?? null, 'partie sans compte').toBeNull(); expect(g.strokes[1]).toBe(2); return g;
}

/* ---------- T1 ---------- */
test('T1 : partie en cours sans compte, compte créé depuis l\'accueil : « Reprendre » reste, la partie est au compte et part au serveur dès qu\'on la reprend', async ({ page, journal }) => {
  const faux = await fauxSupabase(); await faux.brancher(page);
  const avant = await deuxCoups(page);
  await page.goto(CHEMIN); await expect(mot(page, 'Reprendre la partie')).toBeVisible();
  await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#acc')).toBeVisible(); await page.locator('#accIn').click();
  await code(page, 't1-accueil@test.invalid'); await page.locator('#accX').click();
  await expect(mot(page, 'Reprendre la partie'), 'la partie est toujours là').toBeVisible(); await expect(mot(page, 'Statistiques')).toBeVisible();
  const moi = await joueur(faux, 't1-accueil@test.invalid'), g = await etatPartie(page, ID);
  expect(g.id, 'la même partie').toBe(avant.id); expect(g.owner, 'elle est au compte').toBe(moi); expect(g.strokes[1]).toBe(2);
  await mot(page, 'Reprendre la partie').click(); await page.waitForFunction(() => document.body.classList.contains('game'), null, { timeout: 60_000 });
  await expect.poll(async () => (await parties(faux, moi))[0]?.total, { timeout: 20_000, message: 'les deux coups arrivent au serveur, sans nouveau coup' }).toBe(2);
  expect((await parties(faux, moi))[0].fin, 'partie en cours').toBeNull();
  sansErreur(journal);
});

test('T1, T3, T11 : en plein trou, « La garder » dans la carte de score ; la phrase tient après un rechargement ; compte créé, on reste dans le trou et les coups partent tout de suite', async ({ page, journal, browserName }) => {
  const faux = await fauxSupabase(); await faux.brancher(page);
  const avant = await deuxCoups(page);
  await menuPartie(page, 'carte'); await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#sheet .shMem'), 'T3 : la règle des 24 heures est écrite pendant la partie').toBeVisible();
  await expect(page.locator('#sheet .shMem p')).toHaveText('Sans compte, cette partie s’efface au bout de 24 heures.');
  await page.locator('#bMem').click();
  await expect(page.locator('#acc')).toContainText(/Ta partie sera gardée\s*: Le Phare\./);
  await page.reload(); await expect(page.locator('#acc'), 'T11 : la page rouverte').toBeVisible({ timeout: 60_000 });
  await expect(page.locator('#acc'), 'T11 : la phrase est toujours là').toContainText(/Ta partie sera gardée\s*: Le Phare\./);
  await code(page, 't1-trou@test.invalid');
  await expect(page.locator('#acc')).toContainText('Ta partie est gardée.');
  const moi = await joueur(faux, 't1-trou@test.invalid');
  await expect.poll(async () => (await parties(faux, moi))[0]?.total, { timeout: 20_000, message: 'les deux coups arrivent au serveur sans rien toucher' }).toBe(2);
  await page.locator('#accX').click(); await expect(page.locator('body'), 'on est resté dans la partie').toHaveClass(/\bgame\b/);
  const g = await etatPartie(page, ID); expect(g.id).toBe(avant.id); expect(g.owner).toBe(moi); expect(g.strokes[1]).toBe(2);
  // la partie continue : un troisième coup part au compte ; un membre ne lit plus la ligne « Sans compte »
  // (le Safari d'essai ne suit plus le GPS simulé après un rechargement, même sur une page nue : le joueur ne peut pas y avancer, ce coup-là se contrôle dans Chromium)
  if (browserName !== 'webkit') { await aller(page, P[7]); await coup(page);
    await expect.poll(async () => (await parties(faux, moi))[0]?.total, { timeout: 20_000 }).toBe(3); }
  await menuPartie(page, 'carte'); await expect(page.locator('#sheet')).toBeVisible(); await expect(page.locator('#sheet .shMem')).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('tee.garde')), 'la phrase ne reste pas pour une autre fois').toBeNull();
  sansErreur(journal);
});

test('T1 : un compte qui existe déjà entre : la partie sans compte de moins de 24 heures lui revient, celle de plus de 24 heures s\'en va comme avant', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('t1-ancien@test.invalid', { pseudo: 'Ancien' });
  const partie = h => ({ start: 1, nb: 9, i: 0, strokes: { 1: 2 }, shots: { 1: [P[3], P[5]].map(([x, z]) => [x, z, '', null, Date.now() - h * 3600e3]) }, done: {}, tee: 'yellow', id: randomUUID(), t0: Date.now() - h * 3600e3 - 6e5, vu: Date.now() - h * 3600e3, col: '#3ba7ff' });
  const fraiche = partie(2), vieille = partie(30);
  await page.addInitScript(([a, ga, b, gb]) => { if (sessionStorage.getItem('pose')) return; sessionStorage.setItem('pose', '1'); localStorage.setItem(a, JSON.stringify(ga)); localStorage.setItem(b, JSON.stringify(gb)); }, [cle('phare'), fraiche, cle('imperatrice'), vieille]);
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN);
  await expect(mot(page, 'Statistiques'), 'le compte est entré').toBeVisible(); await expect(mot(page, 'Reprendre la partie')).toBeVisible();
  await expect.poll(async () => (await etatPartie(page, 'phare'))?.owner ?? null, { timeout: 10_000, message: 'elle est au compte' }).toBe(moi);
  const g = await etatPartie(page, 'phare'); expect(g.id).toBe(fraiche.id); expect(g.av, 'pas encore envoyée').toBe(1);
  expect(await etatPartie(page, 'imperatrice'), 'plus de 24 heures : effacée, comme avant').toBeNull();
  expect((await parties(faux, moi)).length, 'à l\'accueil, rien n\'est encore parti').toBe(0);
  // le parcours rouvert (écran de départ, sans reprendre) : la partie part au serveur
  await ouvrirParcours(page, 'phare'); await expect(page.locator('#resume')).toBeVisible();
  await expect.poll(async () => (await parties(faux, moi))[0]?.total, { timeout: 20_000 }).toBe(2);
  expect((await etatPartie(page, 'phare')).av, 'la marque « pas encore envoyée » est levée').toBeUndefined();
  sansErreur(journal);
});

// Deux fenêtres (le compte entre dans l'une, la partie est ouverte dans l'autre) : pas d'essai ici. Le faux serveur du banc ne prévient pas l'autre fenêtre
// de la connexion, comme le fait la vraie bibliothèque ; dans l'app iPhone il n'y a qu'une fenêtre.

/* ---------- T2 ---------- */
test('T2 : au club-house, le glissé à gauche sans aucun coup répond « Tu es hors du golf. » et ne note rien ; avec un coup déjà marqué, le trou se finit encore', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, { trous: 9 });
  await expect(page.locator('#remS')).toHaveText(/hors du golf/i, { timeout: 8000 }); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/);
  await glisser(page, -340);
  await expect(page.locator('#toast')).toContainText('Tu es hors du golf.');
  let g = await etatPartie(page, ID); expect(g.done?.[1], 'le trou n\'est pas fini').toBeFalsy(); expect(g.strokes[1] ?? 0, 'aucun coup noté').toBe(0);
  await expect(page.locator('#nextTee')).toBeHidden();
  await aller(page, P[4]); await coup(page); expect(((await etatPartie(page, ID)).shots[1] || []).length).toBe(1);
  await gps(page, CLUB); await expect(page.locator('#remS')).toHaveText(/hors du golf/i, { timeout: 8000 });
  await dansLeTrou(page);
  g = await etatPartie(page, ID); expect(g.done?.[1]).toBeTruthy(); expect(g.strokes[1], 'un coup marqué, puis dans le trou').toBe(2);
  sansErreur(journal);
});

/* ---------- T3 : rien de coupé sur le plus petit écran, dans la langue la plus longue ---------- */
test.describe('T3, 320 × 568 en allemand', () => {
  test.use({ viewport: { width: 320, height: 568 }, locale: 'de-DE' });
  test('la ligne « Sans compte » et son bouton tiennent dans la carte de score d\'une partie de 18 trous', async ({ page, journal }) => {
    await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page);
    await aller(page, P[4]); await coup(page);
    await menuPartie(page, 'carte'); await expect(page.locator('#sheet .shMem')).toBeVisible();
    const m = await page.evaluate(() => { const s = document.getElementById('sheet'), e = s.querySelector('.shMem'), p = e.querySelector('p'), b = document.getElementById('bMem'), r = x => x.getBoundingClientRect();
      return { l: innerWidth, ligne: [r(e).left, r(e).right], texte: [r(p).left, r(p).right, p.scrollWidth - p.clientWidth], bouton: [r(b).left, r(b).right, r(b).height, b.scrollWidth - b.clientWidth], large: s.scrollWidth - s.clientWidth, sousLeBouton: r(p).right <= r(b).left + .5 }; });
    expect(m.ligne[0]).toBeGreaterThanOrEqual(0); expect(m.ligne[1], 'la ligne ne sort pas de l\'écran').toBeLessThanOrEqual(m.l + .5);
    expect(m.texte[2], 'le texte n\'est pas coupé').toBeLessThanOrEqual(1); expect(m.sousLeBouton, 'le texte ne passe pas sous le bouton').toBe(true);
    expect(m.bouton[1]).toBeLessThanOrEqual(m.l + .5); expect(m.bouton[2], 'un bouton de 44 points').toBeGreaterThanOrEqual(44); expect(m.bouton[3], 'le mot du bouton est entier').toBeLessThanOrEqual(1);
    expect(m.large, 'la carte de score ne déborde pas en largeur').toBeLessThanOrEqual(1);
    // la ligne ne pousse plus le tableau : les 18 trous tiennent à l'écran, comme avant le lot
    const t = await page.evaluate(() => { const s = document.getElementById('sheet'), b = e => e.getBoundingClientRect().bottom, l = [...s.querySelectorAll('#score .l')].filter(e => e.getClientRects().length);
      return { coups: Math.max(...l.map(b)), tableau: b(document.getElementById('score')), ligne: s.querySelector('.shMem').getBoundingClientRect().top, h: innerHeight }; });
    expect(t.coups, 'la ligne « Coups » des trous 10 à 18 reste à l\'écran').toBeLessThanOrEqual(t.h); expect(t.ligne, 'la ligne « Sans compte » est sous le tableau').toBeGreaterThanOrEqual(t.tableau);
    sansErreur(journal);
  });
});

test('T3 : pendant la partie la ligne est sous le tableau ; partie finie, elle est sous le score, au-dessus du tableau, comme avant', async ({ page, journal }) => {
  // huit trous finis sans compte, le neuvième à jouer
  const g = { start: 1, nb: 9, i: 8, strokes: {}, shots: {}, done: {}, tee: 'yellow', id: randomUUID(), owner: null, t0: Date.now() - 3 * 3600e3, vu: Date.now() - 6e4, col: '#3ba7ff' };
  for (let n = 1; n <= 8; n++) { const p = trou(ID, n).p, a = p[0], b = p.at(-1); g.done[n] = true; g.strokes[n] = 3; g.shots[n] = [1, 2, 3].map(k => [a[0] + (b[0] - a[0]) * k / 3, a[1] + (b[1] - a[1]) * k / 3, '', null, g.t0 + n * 6e5 + k * 1e5]); }
  await page.addInitScript(([k, g]) => { if (!sessionStorage.getItem('pose')) { localStorage.setItem(k, JSON.stringify(g)); sessionStorage.setItem('pose', '1'); } }, [cle(ID), g]);
  await page.goto(`${CHEMIN}?golf=${ID}`); await reprendre(page);
  const place = () => page.evaluate(() => { const s = document.getElementById('sheet'), y = e => e.getBoundingClientRect(), m = y(s.querySelector('.shMem')), t = y(document.getElementById('score')); return { ligne: [m.top, m.bottom], tableau: [t.top, t.bottom] }; });
  await menuPartie(page, 'carte'); await expect(page.locator('#sheet .shMem')).toBeVisible();
  let o = await place(); expect(o.ligne[0], 'en cours : la ligne est sous le tableau').toBeGreaterThanOrEqual(o.tableau[1]);
  await page.locator('#closeSheet').click(); await expect(page.locator('#sheet')).toBeHidden();
  await page.evaluate(() => document.getElementById('holed').click()); await expect(page.locator('#toastT')).toHaveText('Balle dans le trou'); await page.waitForTimeout(500); await page.locator('#nextTee').click();
  await expect(page.locator('#sheet')).toHaveClass(/\bend\b/); await expect(page.locator('#sheet .shMem')).toBeVisible();
  o = await place(); expect(o.ligne[1], 'finie : la ligne est au-dessus du tableau').toBeLessThanOrEqual(o.tableau[0]);
  await page.locator('#bMem').click(); await expect(page.locator('#acc'), '« La garder » mène toujours au compte').toBeVisible();
  sansErreur(journal);
});

/* ---------- T4 ---------- */
test('T4 : « Se déconnecter » retire du téléphone la partie finie du membre ; sa partie en cours reste gardée, celle d\'un autre n\'est pas touchée', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('t4@test.invalid', { pseudo: 'Quatre' }), lui = randomUUID();
  const base = { start: 1, nb: 9, i: 0, strokes: { 1: 2 }, shots: { 1: [[10, 10, ''], [20, 20, '']] }, done: {}, tee: 'yellow', t0: Date.now() - 9e6, vu: Date.now() - 6e5, col: '#3ba7ff' };
  const finie = o => ({ ...base, id: randomUUID(), owner: o, i: 8, strokes: Object.fromEntries(Array.from({ length: 9 }, (_, k) => [k + 1, 3])), done: Object.fromEntries(Array.from({ length: 9 }, (_, k) => [k + 1, true])), fin: Date.now() - 6e5 });
  const mienne = finie(moi), enCours = { ...base, id: randomUUID(), owner: moi }, autre = finie(lui);
  await page.addInitScript(L => { if (sessionStorage.getItem('pose')) return; sessionStorage.setItem('pose', '1'); for (const [k, g] of L) localStorage.setItem(k, JSON.stringify(g)); },
    [[cle('phare'), mienne], [cle('imperatrice'), enCours], [`${GOLFS.chiberta?.cle || 'golfChiberta'}.partie.v1`, autre]]);
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN);
  await expect(mot(page, 'Reprendre la partie')).toBeVisible();
  expect((await etatPartie(page, 'phare'))?.id, 'avant : la partie finie est dans le téléphone').toBe(mienne.id);
  await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#acc')).toBeVisible(); await page.locator('#accMoi').click();
  await page.locator('#accOut').click(); await expect(page.locator('#accIn')).toBeVisible();
  expect(await etatPartie(page, 'phare'), 'la partie finie du membre n\'est plus dans le téléphone').toBeNull();
  expect((await etatPartie(page, 'imperatrice'))?.id, 'sa partie en cours reste gardée pour sa reconnexion').toBe(enCours.id);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k))?.id, `${GOLFS.chiberta?.cle || 'golfChiberta'}.partie.v1`), 'la partie d\'un autre compte n\'est pas touchée').toBe(autre.id);
  await page.locator('#accX').click(); await expect(mot(page, 'Reprendre la partie'), 'déconnecté : la partie gardée est cachée').toHaveCount(0);
  sansErreur(journal);
});

/* ---------- T5 et T6 : une partie de 18 trous rangée dans la base, coup par coup, à des endroits choisis ---------- */
const dans = ([x, z], p) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) o = !o; } return o; };
const terrain = pt => ['green', 'bunker', 'water', 'fairway', 'tee'].find(k => D.areas.some(a => a.k === k && dans(pt, a.p))) || 'rough';
const metres = (a, b) => distanceVraie(versLatLon(ID, a), versLatLon(ID, b));
const depart = h => (D.tees.find(t => t.h === h.n && t.c === 'white') || { p: h.p[0] }).p;
const pousse = (p, h, avant, droite = 0) => { const pin = h.p.at(-1), l = Math.hypot(pin[0] - p[0], pin[1] - p[1]), u = [(pin[0] - p[0]) / l, (pin[1] - p[1]) / l]; return [p[0] + u[0] * avant - u[1] * droite, p[1] + u[1] * avant + u[0] * droite]; };
const surGreen = (h, d) => { const pin = h.p.at(-1); for (let a = 0; a < 360; a += 10) { const p = [pin[0] + d * Math.cos(a * Math.PI / 180), pin[1] + d * Math.sin(a * Math.PI / 180)]; if (terrain(p) === 'green') return p; } throw new Error(`pas de green à ${d} m du drapeau, trou ${h.n}`); };
function surFairway(h, mini = 120) {
  for (let i = 1, av = 0; i < h.p.length; i++) { const [a, b] = [h.p[i - 1], h.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < l; s += 2) { const p = [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; if (av + s >= mini && metres(p, h.p.at(-1)) > 60 && terrain(p) === 'fairway') return p; }
    av += l; }
  throw new Error(`pas de fairway trouvé au trou ${h.n}`);
}
const dansLeRough = (h, sens) => { const f = surFairway(h); for (let d = 10; d < 70; d += 2) if (terrain(pousse(f, h, 0, sens * d)) === 'rough' && terrain(pousse(f, h, 0, sens * (d + 4))) === 'rough') return pousse(f, h, 0, sens * (d + 4)); throw new Error(`pas de rough au trou ${h.n}`); };
// douze départs (les douze par 4 et par 5 du Phare) : dix sur le fairway, un à gauche, un à droite. Dix sur douze = 83,33 %.
async function dixSurDouze(faux, moi) {
  const longs = D.holes.filter(h => h.par > 3); expect(longs.length, 'le Phare a douze par 4 et par 5').toBe(12);
  const gauche = longs[0].n, droite = longs.at(-1).n, coups = [], scores = [];
  for (const h of D.holes) { const liste = [];
    if (h.par > 3) { const d = h.n === gauche ? dansLeRough(h, -1) : h.n === droite ? dansLeRough(h, 1) : surFairway(h); liste.push(['coup', d, 'DR']); if (h.par === 5) liste.push(['coup', pousse(d, h, 120), 'B3']); }
    if (h.n === 4) liste.push(['coup', surGreen(h, 3), 'F7'], ['trou', null, 'PT']);                   // un birdie : un seul putt
    else { liste.push(['coup', surGreen(h, 3), 'F7'], ['coup', surGreen(h, 1), 'PT']); if (h.n === 2) liste.push(['coup', surGreen(h, 1), 'PT']); liste.push(['trou', null, 'PT']); } // un bogey au trou 2
    let pos = depart(h), no = 0;
    for (const [genre, p, club] of liste) { const fin = genre === 'trou' ? h.p.at(-1) : p, ll = versLatLon(ID, fin); coups.push({ trou: h.n, numero: ++no, genre, lat: ll.latitude, lon: ll.longitude, club }); pos = fin; }
    scores[h.n - 1] = liste.length; }
  expect(D.holes.map(h => scores[h.n - 1] - h.par).filter(e => e).join(), 'un bogey au 2, un birdie au 4, le reste au par').toBe('1,-1');
  const id = randomUUID(), total = scores.reduce((x, y) => x + y, 0);
  await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, $3, 'white', 1, now() - interval '4 hours', now(), $4, 18, $5)`, [id, moi, ID, total, scores]);
  for (const c of coups) await faux.sql('insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres) values ($1, $2, $3, $4, $5, $6, $7, null)', [id, c.trou, c.numero, c.genre, c.lat, c.lon, c.club]);
}
async function ouvrirStatistiques(page) {
  await page.goto(CHEMIN); await page.locator('#pickList [data-act="membre"]').click(); // « Statistiques », dans toutes les langues
  for (const k of ['pa', 'je', 'de']) await page.locator(`#pickMb .mbSt[data-v="${k}"]`).click();
  await expect(page.locator('#pickMb .mbCt.o')).toHaveCount(3); await expect(page.locator('#pickMb [data-a="jeu"]').first()).toBeVisible();
}

test('T5, T6 : « Pars ou mieux d\'affilée » ; dix fairways sur douze : 83 % dans « Jeu », 83 % dans « Départs », et sur la ligne de la partie', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('t6@test.invalid', { pseudo: 'Six' });
  await dixSurDouze(faux, moi); await faux.brancher(page); await connecter(page, user); await ouvrirStatistiques(page);
  const z = page.locator('#pickMb');
  await expect(z.locator('[data-a="jeu"][data-v="fw"] > span').last(), 'Jeu').toHaveText('83 %');
  await expect(z.locator('.mbP[data-a="partie"] > span').nth(3), 'ligne de la partie').toHaveText('83 %');
  const texte = (await z.innerText()).replace(/\s+/g, ' ').toUpperCase();
  expect(texte, 'Départs : le même chiffre que dans « Jeu »').toContain('8 % GAUCHE 83 % FAIRWAY 8 % DROITE');
  expect(texte).not.toContain('84 %');
  expect(texte, 'la série compte le birdie du trou 4 : le mot le dit').toContain('PARS OU MIEUX D’AFFILÉE 16');
  expect(texte).not.toContain('PARS D’AFFILÉE'); expect(texte).toContain('BIRDIES OU MIEUX 1');
  sansErreur(journal);
});

for (const [loc, mots] of [['de-DE', 'Par oder besser in Folge'], ['en-GB', 'Pars or better in a row'], ['es-ES', 'Pares o mejor seguidos'], ['it-IT', 'Par o meglio di fila']]) test.describe(`T5, 320 points, ${loc}`, () => {
  test.use({ viewport: { width: 320, height: 568 }, locale: loc });
  test('le nouveau libellé tient sur sa ligne, le chiffre reste à droite', async ({ page, journal }) => {
    const faux = await fauxSupabase(), { id: moi, user } = await faux.compte(`t5-${loc}@test.invalid`, { pseudo: 'Cinq' });
    await dixSurDouze(faux, moi); await faux.brancher(page); await connecter(page, user); await ouvrirStatistiques(page);
    const ligne = page.locator('#pickMb .mbR.mbK').filter({ hasText: mots }); await expect(ligne).toHaveCount(1);
    const m = await ligne.evaluate(e => { const [a, b] = e.children, r = x => x.getBoundingClientRect(), voisine = e.previousElementSibling;
      return { coupe: a.scrollWidth - a.clientWidth, chiffre: b.textContent.trim(), dansEcran: r(b).right <= innerWidth + .5, cote: r(a).right <= r(b).left + .5, h: r(e).height, hVoisine: voisine ? r(voisine).height : null }; });
    expect(m.coupe, 'le libellé n\'est pas coupé').toBeLessThanOrEqual(1); expect(m.chiffre).toBe('16'); expect(m.dansEcran).toBe(true); expect(m.cote, 'le libellé ne passe pas sous le chiffre').toBe(true);
    if (m.hVoisine) expect(m.h, 'même hauteur que la ligne d\'au-dessus : une seule ligne de texte').toBeLessThanOrEqual(m.hVoisine + 1);
    sansErreur(journal);
  });
});

/* ---------- T7 ---------- */
const DIT = { 'fr-FR': n => `${n} ${n < 2 ? 'mètre' : 'mètres'}`, 'en-GB': n => `${n} ${n === 1 ? 'yard' : 'yards'}`, 'de-DE': n => `${n} Meter`, 'es-ES': n => `${n} ${n === 1 ? 'metro' : 'metros'}`, 'it-IT': n => `${n} ${n === 1 ? 'metro' : 'metri'}` };
for (const loc of Object.keys(DIT)) test.describe(`T7, ${loc}`, () => {
  test.use({ locale: loc });
  test('VoiceOver dit la distance accordée avec son nombre', async ({ page, journal }) => {
    await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, { trous: 9 });
    const vus = [];
    for (const d of [30, 2, 1, 0]) { await aller(page, [PIN[0] + d, PIN[1]]); await page.waitForTimeout(700);
      const [n, dit] = await page.locator('#remV').evaluate(e => [+e.dataset.v, e.getAttribute('aria-label')]); vus.push(n);
      expect(dit, `à ${d} m du drapeau, l'écran montre ${n}`).toBe(DIT[loc](n)); expect(await page.locator('#remV').getAttribute('role')).toBe('img'); }
    expect(vus, 'le singulier a bien été essayé').toContain(1); expect(vus).toContain(0);
    sansErreur(journal);
  });
});
test.describe('T7, anglais en mètres', () => {
  test.use({ locale: 'en-GB' });
  test('« 1 metre », « 2 metres »', async ({ page, journal }) => {
    await page.addInitScript(() => localStorage.setItem('tee.unite', 'm'));
    await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, { trous: 9 });
    for (const d of [2, 1]) { await aller(page, [PIN[0] + d, PIN[1]]); await page.waitForTimeout(700);
      const [n, dit] = await page.locator('#remV').evaluate(e => [+e.dataset.v, e.getAttribute('aria-label')]); expect(dit).toBe(`${n} ${n === 1 ? 'metre' : 'metres'}`); }
    sansErreur(journal);
  });
});

/* ---------- T8 et T9 ---------- */
test('T8 : « 1er coup noté » est donné à une zone d\'annonce, qui se vide avec la note', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, { trous: 9 });
  const zone = page.locator('#remDit'); await expect(zone).toHaveAttribute('role', 'status'); await expect(zone).toHaveText('');
  await aller(page, P[4]); await coup(page);
  await expect(zone).toHaveText('1er coup noté'); await expect(page.locator('#remN')).toHaveText('1er coup noté');
  expect(await zone.evaluate(e => { const r = e.getBoundingClientRect(); return r.width <= 1 && r.height <= 1; }), 'la zone ne se voit pas').toBe(true);
  await expect(zone, 'la note partie, la zone se tait').toHaveText('', { timeout: 9000 });
  sansErreur(journal);
});

test('T9 : carte de score : un bouton nommé par trou, le total nommé, le reste du tableau se tait ; Entrée mène au trou', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, { trous: 9 });
  await aller(page, P[4]); await coup(page);
  await menuPartie(page, 'carte'); await expect(page.locator('#sheet')).toBeVisible();
  const t = page.locator('#score .sc9');
  expect(await t.locator('[role="button"]').evaluateAll(n => n.map(e => e.getAttribute('aria-label')))).toEqual(D.holes.slice(0, 9).map(h => `Trou ${h.n}, Par ${h.par}${h.n === 1 ? ', 1 coup' : ''}`));
  await expect(t.getByRole('button', { name: 'Trou 1, Par 5, 1 coup' })).toBeVisible();
  await expect(t.getByRole('img', { name: /Trous 1 à 9\s*: Par 35, 1 coup/ })).toBeVisible();
  expect(await t.evaluate(e => [...e.children].filter(x => x.getAttribute('aria-hidden') !== 'true' && !x.getAttribute('aria-label')).length), 'tout ce qui n\'est pas nommé est caché à VoiceOver').toBe(0);
  await t.getByRole('button', { name: 'Trou 3, Par 5' }).focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#sheet')).toBeHidden(); await expect(page.locator('#gTagT')).toContainText('3');
  sansErreur(journal);
});

test.describe('T9 en anglais', () => {
  test.use({ locale: 'en-GB' });
  test('le nom du total n\'a pas d\'espace avant les deux-points (détail du contrôle design)', async ({ page, journal }) => {
    await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page, { trous: 9 });
    await aller(page, P[4]); await coup(page);
    await menuPartie(page, 'carte'); await expect(page.locator('#sheet')).toBeVisible();
    const nom = await page.locator('#score .sc9 [role="img"]').getAttribute('aria-label');
    expect(nom, 'anglais : « Holes 1 to 9: Par 35… »').toMatch(/^Holes 1 to 9: Par 35, 1 /); expect(nom).not.toMatch(/\s:/);
    sansErreur(journal);
  });
});

/* ---------- T10 ---------- */
test('T10 : le texte d\'aide du champ de recherche a un contraste de 4,5 au moins', async ({ page, journal }) => {
  await page.goto(CHEMIN); await page.locator('#pickList [data-act="all"]').click();
  const champ = page.getByRole('searchbox', { name: 'Chercher un parcours' }); await expect(champ).toBeVisible();
  const c = await champ.evaluate(i => { const ph = getComputedStyle(i, '::placeholder'), nb = c => c.match(/[\d.]+/g).map(Number), pile = [];
    for (let e = i; e; e = e.parentElement) { const b = nb(getComputedStyle(e).backgroundColor); if (b.length < 4) b.push(1); if (b[3] > 0) pile.unshift(b); }
    let f = [255, 255, 255]; for (const b of pile) f = f.map((v, k) => v * (1 - b[3]) + b[k] * b[3]);            // le fond du champ, posé sur la page
    const op = +ph.opacity, t = nb(ph.color).slice(0, 3).map((v, k) => v * op + f[k] * (1 - op));
    const lum = v => { v = v.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, a = lum(t), b = lum(f);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); });
  expect(c, 'contraste du texte « Golf, ville, région »').toBeGreaterThanOrEqual(4.5);
  sansErreur(journal);
});

/* ---------- T11 : la phrase ne traîne pas ---------- */
test('T11 : « La garder » puis la page refermée sans compte : la page « Devenir membre » rouverte par les réglages ne parle plus de la partie', async ({ page, journal }) => {
  const faux = await fauxSupabase(); await faux.brancher(page);
  await deuxCoups(page);
  await menuPartie(page, 'carte'); await page.locator('#bMem').click();
  await expect(page.locator('#acc')).toContainText(/Ta partie sera gardée\s*: Le Phare\./);
  await page.locator('#accX').click(); await expect(page.locator('#acc')).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('tee.garde'))).toBeNull();
  await page.goto(CHEMIN); await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#acc')).toBeVisible(); await page.locator('#accIn').click();
  await expect(page.locator('#accMl')).toBeVisible(); await expect(page.locator('#acc')).not.toContainText('Ta partie sera gardée');
  sansErreur(journal);
});

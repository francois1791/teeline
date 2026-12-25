// Lot 148 : les corrections du rapport « œil neuf » du 25 décembre qui n'étaient pas dans les lots 146 et 147.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, rapide, CHEMIN, GOLFS, ouvrirAccueil, ouvrirParcours, demarrerPartie, etatPartie, gps, versLatLon, marche, coup, jouerTrou, trou, reprendre } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
const ID = 'imperatrice', cle = `${GOLFS[ID].cle}.partie.v1`;
const genres = async (page, n = 1) => ((await etatPartie(page, ID)).shots[n] || []).map(e => e[2] || 'coup').join(' ');
// une partie de neuf trous, tous finis sauf « reste », posée dans le téléphone
function partie({ reste = 0, coups = 3, id = randomUUID(), owner = null } = {}) {
  const g = { start: 1, nb: 9, i: 8, strokes: {}, shots: {}, done: {}, tee: 'yellow', id, owner, t0: Date.now() - 3 * 3600e3, vu: Date.now() - 6e4, col: '#3ba7ff' };
  for (let n = 1; n <= 9 - reste; n++) { const P = trou(ID, n).p, a = P[0], b = P.at(-1); g.done[n] = true; g.strokes[n] = coups; g.shots[n] = Array.from({ length: coups }, (_, k) => [a[0] + (b[0] - a[0]) * (k + 1) / coups, a[1] + (b[1] - a[1]) * (k + 1) / coups, '', null, g.t0 + n * 6e5 + k * 1e5]); }
  if (!reste) g.fin = g.vu; return g;
}
const poser = (page, g) => page.addInitScript(([k, g]) => { if (!sessionStorage.getItem('pose')) { localStorage.setItem(k, JSON.stringify(g)); sessionStorage.setItem('pose', '1'); } }, [cle, g]);
const annuler = page => page.locator('#toastB').click();

test('2 · partie finie sans compte : « Revoir » à l\'accueil rouvre le résumé, « La garder » mène au compte', async ({ page, journal }) => {
  const faux = await fauxSupabase(); await faux.brancher(page); await poser(page, partie()); await ouvrirAccueil(page);
  const b = page.getByRole('button', { name: /Revoir la partie terminée/ }); await expect(b).toBeVisible(); await expect(page.locator('#pickList .hAb')).toHaveCount(0);
  await page.waitForTimeout(900); await b.click(); await expect(page.locator('#sheet')).toBeVisible({ timeout: 60_000 }); await expect(page.locator('#sheet')).toHaveClass(/\bend\b/);
  await expect(page.locator('.shMem')).toContainText('24 heures'); await page.waitForTimeout(1200);
  await page.locator('#bMem').click(); await expect(page.locator('#acc')).toBeVisible();
  await page.locator('#accX').click(); await expect(page.locator('#acc')).toBeHidden(); await expect(page.locator('#sheet'), 'on revient au résumé').toBeVisible();
  // le compte créé, la ligne s'en va et la partie est rangée
  await page.locator('#bMem').click(); await page.locator('#accMl').click(); await page.locator('#accMail').fill('garde@test.invalid'); await page.locator('#accSend').click(); await page.locator('#accCode').fill('123456');
  await expect.poll(async () => (await faux.sql(`select count(*)::int n from public.parties where parcours = 'imperatrice' and trous = 9`))[0].n, { timeout: 20_000 }).toBe(1);
  await expect(page.locator('#acc')).toContainText('Ta partie est rangée'); await page.locator('#accX').click(); await expect(page.locator('#sheet')).toBeHidden(); await expect(page.locator('#start')).toBeVisible();
  sansErreur(journal);
});

test('2 bis · partie gardée par un membre, ou en cours : pas de « Revoir »', async ({ page }) => {
  await poser(page, partie({ reste: 1 })); await ouvrirAccueil(page);
  await expect(page.getByRole('button', { name: /Reprendre la partie/ })).toBeVisible(); await expect(page.getByRole('button', { name: /Revoir la partie/ })).toHaveCount(0);
});

test('4 et 12 · trou fini : « Annuler » le rouvre, un coup oublié s\'ajoute, se défait, la balle dans le trou se supprime', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await demarrerPartie(page); await jouerTrou(page, ID, 1);
  await expect(page.locator('#toastT')).toHaveText('Balle dans le trou'); await annuler(page);
  expect((await etatPartie(page, ID)).done?.[1]).toBeFalsy(); expect(await genres(page)).toBe('coup coup'); await expect(page.locator('#nextTee')).toBeHidden(); await expect(page.locator('#ball')).toBeVisible();
  await page.evaluate(() => document.getElementById('holed').click()); await expect(page.locator('#nextTee')).toBeVisible(); await page.waitForTimeout(700);
  // toucher la carte, loin des coups déjà notés
 
  const manque = page.locator('#toastT').filter({ hasText: 'Il manque un coup ici ?' });
  for (const y of [330, 345, 310]) { if (await manque.isVisible()) break; await page.mouse.click(196, y); await page.waitForTimeout(1200); if (await page.locator('#shotX').isVisible()) await page.locator('#shotX').click(); }
  await expect(manque, 'la carte propose d\'ajouter le coup').toBeVisible();
  await annuler(page); await expect(page.locator('#toastT')).toHaveText('Coup ajouté'); let g = await etatPartie(page, ID);
  expect(g.shots[1].length).toBe(4); expect(g.strokes[1]).toBe(4); expect(g.done[1]).toBe(true);
  const T = g.shots[1].map(e => e[4]); expect(T, 'les heures restent dans l\'ordre').toEqual([...T].sort((a, b) => a - b));
  await annuler(page); g = await etatPartie(page, ID); expect(g.shots[1].length).toBe(3); expect(g.strokes[1]).toBe(3); expect(g.done[1]).toBe(true);
  // la balle dans le trou se choisit au drapeau et se supprime
  await page.waitForTimeout(400); const p = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  let vu = false; for (let y = 90; y < 420 && !vu; y += 22) for (let x = 60; x < 340 && !vu; x += 28) {
    await page.mouse.click(x, y); await page.waitForTimeout(60);
    if (await page.locator('#shotX').isVisible()) { if ((await page.locator('#shotT').textContent()).startsWith('Balle dans')) vu = true; else await page.locator('#shotX').click(); }
  }
  expect(vu, 'la balle dans le trou se touche ' + p).toBe(true); await expect(page.locator('#shotMove')).toBeHidden();
  await page.locator('#shotDel').click(); await expect(page.locator('#toastT')).toHaveText('Coup supprimé'); expect((await etatPartie(page, ID)).done?.[1]).toBeFalsy(); await expect(page.locator('#nextTee')).toBeHidden();
  await annuler(page); expect((await etatPartie(page, ID)).done[1]).toBe(true); await expect(page.locator('#nextTee')).toBeVisible();
  sansErreur(journal);
});

test('12 · une pénalité se défait d\'un toucher', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await demarrerPartie(page); await gps(page, versLatLon(ID, marche(ID, 1, 4)[1])); await coup(page); await expect.poll(() => genres(page)).toBe('coup');
  for (const b of ['#penOB', '#penHZ']) { await gps(page, versLatLon(ID, marche(ID, 1, 4)[2])); await page.waitForTimeout(500);
    await page.evaluate(() => document.getElementById('pen').click()); await page.locator(b).click(); await expect(page.locator('#toastB')).toHaveText('Annuler'); expect(await genres(page)).toMatch(/p$/); if (b === '#penOB')
    await annuler(page); expect(await genres(page)).toBe('coup'); expect((await etatPartie(page, ID)).drop || 0).toBe(0); }
  sansErreur(journal);
});

test('13 · carte de score : toute la colonne se touche ; ensuite on revient au trou en cours', async ({ page, journal }) => {
  await poser(page, partie({ reste: 4 })); await page.goto(`${CHEMIN}?golf=${ID}`); await reprendre(page);
  await page.locator('#bOpt').click(); await page.locator('#gMenu [data-m="carte"]').click(); await expect(page.locator('#sheet')).toBeVisible();
  await page.locator('#score .s[data-n="2"]').click(); await expect(page.locator('#sheet')).toBeHidden(); expect((await etatPartie(page, ID)).i).toBe(1);
  await expect(page.locator('#toastT')).toContainText('Il manque un coup ?'); await expect(page.locator('#nextTee')).toHaveText('Trou 6'); await page.waitForTimeout(500);
  await page.locator('#nextTee').click(); await expect.poll(async () => (await etatPartie(page, ID)).i).toBe(5);
  sansErreur(journal);
});

test('14 · GPS imprécis : le coup est noté et l\'app prévient', async ({ page }) => {
  await ouvrirParcours(page, ID); await demarrerPartie(page); await gps(page, versLatLon(ID, marche(ID, 1, 4)[1]), 80); await page.waitForTimeout(400); await coup(page);
  await expect(page.locator('#toastT')).toHaveText(/GPS précis à 80\sm près/);
});

test('15 et 18 · « london », « munich » et « wales » trouvent des parcours ; Le Phare part des jaunes', async ({ page, journal }) => {
  await ouvrirAccueil(page); await page.locator('#pickList [data-act="all"]').click(); const q = page.getByRole('searchbox', { name: 'Chercher un parcours' }), L = page.locator('.hAllT .hRow');
  for (const m of ['london', 'munich', 'wales', 'germany']) { await q.fill(m); await expect(L.first(), m).toBeVisible(); }
  await q.fill('zzzz'); await expect(L).toHaveCount(0);
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page); await gps(page, versLatLon('phare', marche('phare', 1, 4)[1])); await coup(page);
  expect((await etatPartie(page, 'phare')).tee).toBe('yellow'); sansErreur(journal);
});

test('5 · neuf trous à −3 : les statistiques disent −3 sur 9 trous, pas −6', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('neuf@test.invalid', { pseudo: 'Neuf' }); const pars = Array.from({ length: 9 }, (_, i) => trou(ID, i + 1).par), sc = pars.map((p, i) => p - (i < 3 ? 1 : 0));
  const pose = (s, n) => faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, 'imperatrice', 'white', 1, now() - interval '${n} days 3 hours', now() - interval '${n} days', $3, 9, $4)`, [randomUUID(), moi, s.reduce((a, b) => a + b), `{${s}}`]);
  await pose(sc, 0); await pose(sc, 1); await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN); await page.locator('#pickList [data-act="membre"]').click();
  const M = page.locator('#pickMb'); await expect(M.locator('.mbN b')).toHaveText('−3'); await expect(M.locator('.mbN p')).toContainText(/sur 9 trous/i); await expect(M).not.toContainText('sur 18 trous'); await page.waitForTimeout(1200);
  await M.locator('.mbSt[data-v="je"]').click(); await expect(M.locator('.mbJ small').first()).toHaveText('sur 9 trous'); await page.waitForTimeout(900);
  sansErreur(journal);
});

test('9 · compte supprimé : la partie du téléphone redevient une partie sans compte', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('adieu2@test.invalid', { pseudo: 'Adieu' }); await poser(page, partie({ reste: 2, owner: moi })); await faux.brancher(page); await connecter(page, user);
  await page.goto(CHEMIN); await page.locator('#pick .acctBtn').first().click(); await page.locator('#accMoi').click(); await page.locator('#accDel').click(); await expect(page.locator('#acc')).toContainText('Gardées 24 heures'); await page.waitForTimeout(600);
  await page.locator('#accDelTx').fill('supprimer'); await page.locator('#accDelOk').click(); await expect(page.locator('.accMsg')).toHaveText('Ton compte a été supprimé.');
  const g = await etatPartie(page, ID); expect(g).not.toBeNull(); expect(g.owner).toBeNull();
  await page.locator('#accX').click(); await expect(page.getByRole('button', { name: /Reprendre la partie/ })).toBeVisible(); sansErreur(journal);
});

test('11 · pas d\'application e-mail : l\'app donne l\'adresse', async ({ page }) => {
  await page.route(/^mailto:/, r => r.abort()); await page.goto(CHEMIN); await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#acc')).toBeVisible(); await page.waitForTimeout(900);
  await page.locator('#acc').getByRole('button', { name: /Signaler un problème/ }).click(); await page.waitForTimeout(700);
  await page.locator('#acc a[href^="mailto:"]').first().click(); await expect(page.locator('#cfm')).toBeVisible(); await expect(page.locator('#cfm')).toContainText('contact@teeline.eu'); await page.waitForTimeout(700);
});

for (const w of [390, 320]) test(`17 · tous les noms de parcours tiennent en haut de l'écran de départ (${w} points)`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: w === 320 ? 568 : 844 }); await ouvrirParcours(page, ID); await page.waitForTimeout(500);
  const L = await page.evaluate(async () => { const s = await (await fetch(location.pathname)).text(), N = [...new Set([...s.matchAll(/\bshort:(?:tt\()?(['"])(.*?)\1/g)].map(m => m[2]))], h = document.getElementById('mName'), K = [];
    for (const n of N) { h.textContent = n; dispatchEvent(new Event('resize')); if (h.scrollHeight > h.clientHeight + 1 || h.scrollWidth > h.clientWidth + 1) K.push(n); } h.textContent = N.sort((a, b) => b.length - a.length)[0]; dispatchEvent(new Event('resize')); return [N.length, K, h.textContent]; });
  expect(L[0]).toBeGreaterThan(100); expect(L[1], JSON.stringify(L)).toEqual([]);
});

test('dernier trou : le message « Balle dans le trou » ne reste pas sur le résumé', async ({ page, journal }) => {
  await poser(page, partie({ reste: 1 })); await page.goto(`${CHEMIN}?golf=${ID}`); await reprendre(page); await page.evaluate(() => document.getElementById('holed').click());
  await expect(page.locator('#toastT')).toHaveText('Balle dans le trou'); await page.waitForTimeout(500); await page.locator('#nextTee').click();
  await expect(page.locator('#sheet')).toHaveClass(/\bend\b/); await expect(page.locator('#toast')).toBeHidden(); sansErreur(journal);
});

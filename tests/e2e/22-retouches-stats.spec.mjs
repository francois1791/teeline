// Retours de francois du 23/12 au soir (lot 136) : le menu qui sautait après la connexion, Statistiques qui ne s'ouvrait pas, la ligne glissée
// par-dessus le trait, « Profil » dans Réglages, les liens du bas qui montent du bord, l'exemple au hasard même avec une partie.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, rapide, CHEMIN } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);
const mots = page => page.locator('#pickList .hL .hT').evaluateAll(L => L.map(e => [e.textContent, Math.round(e.getBoundingClientRect().top)]));
const membre = page => page.locator('#pickList [data-act="membre"]');
async function avecPartie(page) {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('retouche@test.invalid', { pseudo: 'Retouche' });
  await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, 'imperatrice', 'white', 1, now() - interval '3 hours', now(), 4, 1, '{4}')`, [randomUUID(), moi]);
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN); await expect(membre(page)).toBeVisible();
}

test.describe('avec les mouvements', () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'no-preference' }));
  test('après la connexion, l\'accueil revient avec « Statistiques » déjà à sa place : aucun mot ne saute', async ({ page, journal }) => {
    const faux = await fauxSupabase(); await faux.brancher(page); await page.goto(CHEMIN);
    await page.locator('#pick .acctBtn').first().click(); await page.waitForTimeout(1200);
    await page.locator('#accIn').click(); await page.locator('#accMl').click(); await page.locator('#accMail').fill('saut@test.invalid'); await page.locator('#accSend').click();
    await page.locator('#accCode').fill('123456'); await expect(page.locator('#accMoi')).toContainText('Profil'); await page.waitForTimeout(2200);
    // la place des mots au premier instant où les réglages ont disparu
    await page.evaluate(() => { new MutationObserver((_, o) => { if (document.getElementById('acc').hidden) { o.disconnect(); requestAnimationFrame(() => { window.__la = [...document.querySelectorAll('#pickList .hL .hT')].map(e => [e.textContent, Math.round(e.getBoundingClientRect().top), getComputedStyle(e).opacity]); }); } }).observe(document.getElementById('acc'), { attributes: true }); });
    await page.locator('#accX').click(); await page.waitForFunction(() => window.__la);
    const la = await page.evaluate(() => window.__la); expect(la.map(x => x[0])).toEqual(['Les parcours', 'Statistiques', 'Découvrir']); expect(la.map(x => x[2])).toEqual(['1', '1', '1']);
    await page.waitForTimeout(900); expect(await mots(page)).toEqual(la.map(x => x.slice(0, 2)));
    sansErreur(journal);
  });
  test('Réglages : Crédits, Mentions… montent du bas de l\'écran, sans le traverser', async ({ page }) => {
    await page.goto(CHEMIN); await page.waitForTimeout(1000);
    await page.evaluate(() => { window.__y = []; (function f() { const a = document.querySelector('.accPied.bas a'); if (a && !document.getElementById('acc').hidden) __y.push(a.getBoundingClientRect().top); requestAnimationFrame(f); })(); });
    await page.locator('#pick .acctBtn').first().click(); await page.waitForTimeout(1900);
    const y = await page.evaluate(() => __y), fin = y.at(-1); expect(y.length).toBeGreaterThan(5); expect(Math.min(...y)).toBeGreaterThan(fin - 2); expect(Math.max(...y)).toBeGreaterThan(fin + 20);
  });
});

test('Statistiques : le serveur ne répond pas du tout, la page le dit, puis « Réessayer » montre les parties', async ({ page }) => {
  test.setTimeout(90_000);
  await avecPartie(page); await page.waitForTimeout(800);
  await page.evaluate(() => { const m = window.__teeMock, f = m.from.bind(m), muet = new Proxy({}, { get: (_, k) => k === 'then' ? () => {} : () => muet }); window.__muet = true; m.from = t => t === 'parties' && window.__muet ? muet : f(t); }); // ni réponse ni erreur
  await membre(page).click(); await expect(page.locator('#pickMb .mbAt')).toBeVisible();
  const b = page.locator('#pickMb').getByRole('button', { name: 'Réessayer' }); await expect(b).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => { window.__muet = false; }); await b.click();
  await expect(page.locator('#pickMb .mbSt[data-v="pa"]')).toBeVisible({ timeout: 20_000 });
});

test('Statistiques : un fichier qui n\'arrive pas au premier toucher, l\'app se recharge et ouvre la page', async ({ page }) => {
  await avecPartie(page); let n = 0;
  await page.route(/\/membre\.js/, r => n++ ? r.fallback() : r.abort());
  await membre(page).click();
  await expect(page.locator('#pickMb .mbSt[data-v="pa"]')).toBeVisible({ timeout: 30_000 }); expect(n).toBeGreaterThan(1);
});
test('Statistiques : le fichier manque encore après le rechargement, l\'app le dit', async ({ page }) => {
  await avecPartie(page); await page.route(/\/membre\.js/, r => r.abort());
  await membre(page).click(); await expect(page.locator('#cfm')).toBeVisible({ timeout: 30_000 }); await expect(page.locator('#cfmH')).toHaveText('Pas de réseau');
});

test('une partie : exemple au hasard puis retour ; la partie ouverte se glisse sans passer sur le trait ni emporter son point', async ({ page, journal }) => {
  await avecPartie(page); await membre(page).click();
  await page.locator('#pickMb [data-a="exemple"]').click(); await expect(page.locator('#pickMb [data-a="reel"]')).toBeVisible({ timeout: 30_000 }); await expect(page.locator('#pickMb .mbCo').first()).toBeVisible();
  await page.locator('#pickMb [data-a="reel"]').click(); await expect(page.locator('#pickMb')).toContainText('La courbe apparaît à partir de deux parties');
  await page.locator('#pickMb .mbSt[data-v="pa"]').click(); await page.locator('#pickMb .mbP[data-a="partie"]').click(); await expect(page.locator('#pickMb')).toContainText('quatre longs coups');
  const w = page.locator('#pickMb .mbGl').first(); await w.scrollIntoViewIfNeeded(); const r = await w.boundingBox(), y = r.y + r.height / 2, point = () => page.locator('#pickMb .mbPo').boundingBox(), p0 = await point();
  await page.mouse.move(r.x + r.width - 60, y); await page.mouse.down(); await page.mouse.move(r.x + r.width - 170, y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(400);
  expect(await w.locator('.mbP').evaluate(e => getComputedStyle(e).transform)).not.toBe('none'); expect(await point()).toEqual(p0);
  // rien de la ligne n'est dessiné sur le trait ni à sa gauche
  expect(await page.evaluate(([x, y]) => [-4, -1, 0].map(d => !!document.elementFromPoint(x + d, y + 18)?.closest('.mbGl')), [r.x, y])).toEqual([false, false, false]);
  sansErreur(journal);
});

// Lot 145 (24 décembre) : « Demander ce parcours » et la partie dessinée sur 18 trous.
import { test, expect, sansErreur, ouvrirAccueil, donnees, GOLFS, CHEMIN, reprendre, rapide } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
async function chercher(page, q) { await page.locator('#pickList [data-act="all"]').click(); await page.getByRole('searchbox', { name: 'Chercher un parcours' }).fill(q); }

test('recherche vide, membre : le nom est déjà écrit dans la demande, le retour ramène à la liste', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { user } = await faux.compte('m@test.invalid', { pseudo: 'Membre' });
  await faux.brancher(page); await connecter(page, user); await ouvrirAccueil(page);
  await page.waitForTimeout(800); await chercher(page, 'Zlacanau'); await page.screenshot({ path: '/tmp/work/n/ask1.png' });
  await page.locator('.hAsk').click();
  await expect(page.locator('#accBugT')).toHaveValue('Zlacanau');
  await page.waitForTimeout(800); await page.screenshot({ path: '/tmp/work/n/ask2.png' });
  await page.locator('#accFil').click(); await expect(page.locator('#acc')).toBeHidden(); await expect(page.locator('.hAsk')).toBeVisible(); // lot 162 : le rond retour, le titre ne se touche plus
  await page.locator('.hAsk').click(); await page.locator('#accBugOk').click();
  await expect(page.locator('#acc')).toContainText('Merci, c’est envoyé.');
  await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/work/n/ask3.png' });
  sansErreur(journal);
});
test('recherche vide, sans compte : un e-mail avec le nom', async ({ page, journal }) => {
  await ouvrirAccueil(page); await chercher(page, 'Zlacanau & Zz');
  await page.evaluate(() => { HTMLAnchorElement.prototype.click = function () { window.__lien = this.href; }; });
  await page.locator('.hAsk').click();
  await expect.poll(() => page.evaluate(() => window.__lien || '')).toMatch(/^mailto:contact@teeline\.eu\?subject=.*&body=Zlacanau%20%26%20Zz$/);
  sansErreur(journal);
});
test('partie dessinée sur 18 trous : chaque trou au-dessus de sa colonne', async ({ page, journal }) => {
  const D = donnees('phare'), t0 = Date.now() - 4 * 3600e3, strokes = {}, done = {}, shots = {};
  for (const h of D.holes) { const a = h.p[0], b = h.p.at(-1), n = h.par, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; strokes[h.n] = n; done[h.n] = true;
    shots[h.n] = Array.from({ length: n }, (_, k) => { const f = Math.min(1, (k + 1) / (n - 1)), e = k ? 0 : 14; return [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / L * e, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / L * e, '', null, t0 + h.n * 6e5 + k * 1e5]; }); }
  shots[3] = []; // un trou sans aucun coup placé
  const G = { start: 1, i: 17, strokes, shots, done: { ...done, 18: false }, tee: 'white', id: '11111111-2222-4333-8444-555555555555', t0, vu: Date.now() - 60e3, col: '#3ba7ff' };
  await page.addInitScript(([k, g]) => { if (!sessionStorage.getItem('pose')) { localStorage.setItem(k, JSON.stringify(g)); sessionStorage.setItem('pose', '1'); } }, [`${GOLFS.phare.cle}.partie.v1`, G]);
  await page.goto(`${CHEMIN}?golf=phare`); await reprendre(page);
  await expect(page.locator('#gTagT')).toHaveText(/Trou 18$/i);
  await page.evaluate(() => { G.done[18] = true; openSheet(); }).catch(() => {});
  await page.locator('#gMenu').waitFor({ state: 'attached' });
  if (await page.locator('#sheet').isHidden()) { const { jouerTrou } = await import('../outils/aide.mjs'); await jouerTrou(page, 'phare', 18); await page.locator('#nextTee').click(); }
  await expect(page.locator('#sheetH')).toHaveText('Partie terminée');
  await expect(page.locator('.trG svg')).toHaveCount(18);
  const ecarts = await page.evaluate(() => [...document.querySelectorAll('.trG')].flatMap(g => { const c = [...g.nextElementSibling.children].slice(1, 10); return [...g.querySelectorAll('svg')].map((s, i) => { const a = s.getBoundingClientRect(), b = c[i].getBoundingClientRect(); return Math.abs(a.left + a.width / 2 - b.left - b.width / 2); }); }));
  expect(Math.max(...ecarts)).toBeLessThan(1);
  await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/work/n/f18a.png' });
  await page.locator('#sheet .sh').evaluate(e => { e.scrollTop = 9999; }); await page.screenshot({ path: '/tmp/work/n/f18b.png' });
  sansErreur(journal);
});

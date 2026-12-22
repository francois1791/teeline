// Le lot 122 (22 décembre) : la bienvenue du premier lancement, le retour du pouce le long du trait, et le message « GPS refusé » qui ne reste plus.
import { test, expect, sansErreur, couperServices, ouvrirAccueil, ouvrirParcours, demarrerPartie, rapide, coup, etatPartie, CHEMIN } from '../outils/aide.mjs';
import { fauxSupabase } from '../outils/faux-supabase.mjs';

const mots = page => page.locator('#pickList .hL').evaluateAll(n => n.map(e => e.getAttribute('aria-label')));
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom, exact: true });
// tirer depuis le trait vers la droite, comme le pouce : « dx » points, en « ms » millisecondes
async function tirer(page, dx, { y = 420, x = 24, ms = 260 } = {}) {
  const c = await page.context().newCDPSession(page), pt = X => [{ x: X, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }], n = 12;
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x) });
  for (let i = 1; i <= n; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x + dx * i / n) }); await page.waitForTimeout(ms / n); }
  await page.waitForTimeout(120); // le doigt s'arrête avant de lâcher : ce n'est pas un coup sec
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach();
}

test.describe('premier lancement', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  for (const calme of [true, false]) test(`la bienvenue ${calme ? '(moins d\'animations)' : '(animée)'} : jouer sans compte mène à l'accueil, Découvrir en premier ; elle ne revient pas`, async ({ page, journal }) => {
    await page.emulateMedia({ reducedMotion: calme ? 'reduce' : 'no-preference' });
    await page.goto(CHEMIN);
    await expect(page.locator('#acc.bv')).toBeVisible();
    await page.getByRole('button', { name: 'Jouer sans compte' }).click();
    await expect(page.locator('#acc')).toBeHidden();
    await expect.poll(() => mots(page)).toEqual(['Découvrir', 'Les parcours']);
    await page.reload();
    await expect(page.locator('#pickList .hL').first()).toBeVisible();
    await expect(page.locator('#acc')).toBeHidden();
    await mot(page, 'Les parcours').click();
    await expect(page.locator('#pickAll .hTi')).toBeVisible();
    await page.goto('about:blank'); await page.goto(CHEMIN);
    await expect.poll(async () => JSON.parse(await page.evaluate(() => localStorage.getItem('tee.bienvenue')))).toBe(2);
    sansErreur(journal);
  });

  test('la bienvenue : créer son compte tout de suite, puis l\'accueil avec Statistiques', async ({ page, journal }) => {
    const faux = await fauxSupabase(); await faux.brancher(page);
    await page.goto(CHEMIN);
    await page.locator('#accMl').click();
    await page.locator('#accMail').fill('nina@test.invalid');
    await page.locator('#accSend').click();
    await page.locator('#accCode').fill('123456');
    await expect(page.locator('#acc')).toBeHidden();
    await expect.poll(() => mots(page)).toEqual(['Découvrir', 'Les parcours', 'Statistiques']);
    const [p] = await faux.sql('select p.pseudo from public.profils p join auth.users u on u.id = p.id where u.email = $1', ['nina@test.invalid']);
    expect(p.pseudo).toBe('Nina');
    sansErreur(journal);
  });

  test('la bienvenue sans réseau : l\'e-mail ne part pas, un message le dit, et on peut jouer quand même', async ({ page, journal }) => {
    await page.goto(CHEMIN);
    await page.locator('#accMl').click();
    await page.locator('#accMail').fill('nina@test.invalid');
    await page.locator('#accSend').click();
    await expect(page.locator('.accMsg')).toContainText('Vérifie la connexion internet');
    await page.locator('#accFil').click();
    await page.getByRole('button', { name: 'Jouer sans compte' }).click();
    await expect(page.locator('#acc')).toBeHidden();
    expect(journal.erreurs).toEqual([]);
  });
});

test.describe('le retour du pouce', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'les doigts simulés n\'existent que dans Chromium ; sur iPhone, essayé par le fil de l\'app native');
  for (const calme of [true, false]) test(`${calme ? 'moins d\'animations' : 'animé'} : de la liste à l'accueil, et des réglages page par page ; un petit geste ne fait rien`, async ({ page, journal }) => {
    await page.emulateMedia({ reducedMotion: calme ? 'reduce' : 'no-preference' });
    await ouvrirAccueil(page); await page.waitForTimeout(1000);
    await mot(page, 'Les parcours').click();
    await expect(page.locator('#pickAll')).toBeVisible(); await page.waitForTimeout(1300);
    await tirer(page, 40); await page.waitForTimeout(500);
    await expect(page.locator('#pickAll'), 'lâché avant le cran : la page reste').toBeVisible();
    await tirer(page, 110);
    await expect(page.locator('#pickAll')).toBeHidden(); await page.waitForTimeout(1000);
    await page.locator('#pick .acctBtn').first().click(); await page.waitForTimeout(1300);
    await page.locator('#accAff').click();
    await expect(page.locator('#accTl')).toHaveText('Affichage'); await page.waitForTimeout(1300);
    await tirer(page, 110, { y: 560 });
    await expect(page.locator('#accTl')).toHaveText('Réglages'); await page.waitForTimeout(1300);
    await tirer(page, 110, { y: 560 });
    await expect(page.locator('#acc')).toBeHidden();
    await expect(page.locator('.corde'), 'la corde ne reste pas à l\'écran').toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.className)).not.toMatch(/tire|tendu/);
    sansErreur(journal);
  });

  test('en partie, un doigt parti du bord ne quitte pas la partie', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await demarrerPartie(page); await page.waitForTimeout(600);
    await tirer(page, 160, { y: 250, x: 8 });
    await expect(page.locator('body')).toHaveClass(/\bgame\b/);
    sansErreur(journal);
  });
});

test('GPS refusé : la raison s\'affiche, puis s\'efface dès que la balle est posée au doigt, et les coups se notent', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], ...rapide });
  await couperServices(ctx); const page = await ctx.newPage(), erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  try {
    await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
    await expect(page.locator('#remS')).toContainText('GPS refusé');
    await page.mouse.click(200, 300);
    await expect(page.locator('#remS')).not.toContainText('GPS refusé');
    // assez loin du départ : tout près, l'app demande d'abord si la balle est bien là
    await page.mouse.click(200, 220); await coup(page);
    await expect(page.locator('#gBot')).not.toHaveClass(/note/, { timeout: 9000 });
    await page.mouse.click(200, 220); await coup(page);
    expect((await etatPartie(page, 'phare')).shots[1]).toHaveLength(2);
    await expect(page.locator('#remS')).not.toContainText('GPS refusé');
    expect(erreurs).toEqual([]);
  } finally { await ctx.close(); }
});

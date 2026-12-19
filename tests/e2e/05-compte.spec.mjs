// Compte joueur et envoi des parties, testés contre la BASE DE TEST LOCALE (vrai schéma, vraies règles d'accès,
// vraies fonctions SQL), grâce au faux Supabase (outils/faux-supabase.mjs). Aucune donnée réelle, aucun e-mail envoyé :
// les adresses finissent en .invalid (domaine réservé qui n'existe pas) et le code est toujours 123456.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, rapide, CHEMIN, jouerTrou, coup, gps } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);

async function ouvrirCompte(page) {
  await page.goto(CHEMIN);
  await page.locator('.memB').first().click();
  await expect(page.locator('#acc')).toBeVisible();
}
const parties = (faux, joueur) => faux.sql('select id, joueur, parcours, total, trous, scores, fin from public.parties where joueur = $1', [joueur]);

test('créer un compte : e-mail, code à 6 chiffres, pseudo tiré de l\'adresse ; mauvais code expliqué en français', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  await faux.brancher(page);
  await ouvrirCompte(page);
  await page.locator('#accMail').fill('lea.martin@test.invalid');
  await page.locator('#accSend').click();
  await expect(page.locator('#accBody')).toContainText('Code envoyé');
  expect(faux.journal.emails, 'demande de code (aucun e-mail réellement envoyé)').toEqual(['lea.martin@test.invalid']);
  await page.locator('#accCode').fill('000000');
  await expect(page.locator('.accMsg')).toHaveText('Code incorrect ou expiré. Redemandez un code.');
  await page.locator('#accCode').fill('123456');
  await expect(page.locator('#accTl')).toHaveText('Mon compte');
  await expect(page.locator('.accMe')).toContainText('Lea');
  const [u] = await faux.sql(`select u.id, p.pseudo, p.type_compte::text t from auth.users u join public.profils p on p.id = u.id where u.email = 'lea.martin@test.invalid'`);
  expect(u, 'compte et profil créés dans la base').toMatchObject({ pseudo: 'Lea', t: 'gratuit' });
  // « Signaler un problème » : le message arrive dans la table des retours, au nom du joueur
  await page.locator('#accBug').click();
  await page.locator('#accBugT').fill('Test : le drapeau du 7 est mal placé');
  await page.locator('#accBugOk').click();
  await expect(page.locator('.accMsg')).toContainText('Merci');
  const r = await faux.sql('select auteur, texte from public.retours');
  expect(r).toEqual([{ auteur: u.id, texte: 'Test : le drapeau du 7 est mal placé' }]);
  sansErreur(journal);
});

test('partie jouée en étant connecté : elle arrive dans la base avec chaque coup, puis « Historique » permet de la supprimer', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('jo@test.invalid', { pseudo: 'Jo' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  await jouerTrou(page, 'imperatrice', 1);
  await page.locator('#nextTee').click();
  await jouerTrou(page, 'imperatrice', 2);
  await expect.poll(async () => (await parties(faux, moi))[0]?.trous, { timeout: 15000, message: 'partie envoyée' }).toBe(2);
  const [p] = await parties(faux, moi);
  expect(p).toMatchObject({ parcours: 'imperatrice', total: 6, trous: 2 });
  expect(p.scores.slice(0, 3)).toEqual([3, 3, null]);
  const c = await faux.sql('select trou, numero, genre, lat, lon from public.coups where partie = $1 order by trou, numero', [p.id]);
  expect(c.map(x => `${x.trou}.${x.numero} ${x.genre}`)).toEqual(['1.1 coup', '1.2 coup', '1.3 trou', '2.1 coup', '2.2 coup', '2.3 trou']);
  // le 1er coup est bien enregistré là où était le joueur (à 20 cm près)
  const vrai = versLatLon('imperatrice', marche('imperatrice', 1, 4)[1]);
  expect(Math.abs(c[0].lat - vrai.latitude)).toBeLessThan(2e-6);
  expect(Math.abs(c[0].lon - vrai.longitude)).toBeLessThan(3e-6);
  // Historique des parties → ouvrir la partie → la supprimer
  await ouvrirCompte(page);
  await page.locator('#accMP').click();
  await expect(page.locator('#mp')).toBeVisible();
  await expect(page.locator('.mpCard[data-id]')).toHaveCount(1);
  await page.locator('.mpCard[data-id]').first().click();
  await page.locator('#mpDelA').click();
  await page.locator('#mpDelOk').click();
  await expect(page.locator('.mpCard[data-id]')).toHaveCount(0);
  await expect.poll(async () => (await parties(faux, moi)).length).toBe(0);
  expect((await faux.sql('select count(*)::int n from public.coups'))[0].n, 'les coups partent avec la partie').toBe(0);
  sansErreur(journal);
});

test('mode avion : la partie attend dans le téléphone et part toute seule au retour du réseau', async ({ page, context, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('avion@test.invalid', { pseudo: 'Avion' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  await context.setOffline(true);
  await jouerTrou(page, 'imperatrice', 1);
  await page.waitForTimeout(4000);
  expect(await parties(faux, moi), 'rien ne part sans réseau').toEqual([]);
  const file = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('tee.envoi.v1') || '{}')).length);
  expect(file, 'partie gardée dans la file d\'attente du téléphone').toBe(1);
  await context.setOffline(false);
  await expect.poll(async () => (await parties(faux, moi))[0]?.trous, { timeout: 15000 }).toBe(1);
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('tee.envoi.v1') || '{}')).length)).toBe(0);
  sansErreur(journal);
});

test('serveur en panne : rien n\'est perdu, le compte affiche la partie en attente, elle part quand le serveur revient', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('panne@test.invalid', { pseudo: 'Panne' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  faux.panne = true;
  await jouerTrou(page, 'imperatrice', 1);
  await page.waitForTimeout(4000);
  expect(await parties(faux, moi)).toEqual([]);
  await ouvrirCompte(page);
  await expect(page.locator('#accBody')).toContainText(/1 partie en attente d'envoi/);
  faux.panne = false;
  // retour dans l'app (l'iPhone repasse l'app au premier plan) : nouvel essai
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(async () => (await parties(faux, moi))[0]?.trous, { timeout: 15000 }).toBe(1);
  const erreursConsole = journal.console.filter(t => !/envoi partie/.test(t));
  journal.console.length = 0; journal.console.push(...erreursConsole); // l'avertissement « envoi partie » pendant la panne est normal
  sansErreur(journal);
});

test('déconnexion : la partie du compte disparaît de l\'écran ; elle revient à la reconnexion', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { user } = await faux.compte('deco@test.invalid', { pseudo: 'Deco' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
  await coup(page);
  await page.goto(CHEMIN);
  await expect(page.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Reprendre la partie/);
  await page.locator('.memB').first().click();
  await page.locator('#accOut').click();
  await expect(page.locator('#accMail')).toBeVisible();
  await page.locator('#accX').click();
  await expect(page.locator('#pickList .hL').first()).not.toHaveAttribute('aria-label', /Reprendre la partie/);
  // reconnexion avec le code
  await page.locator('.memB').first().click();
  await page.locator('#accMail').fill('deco@test.invalid');
  await page.locator('#accSend').click();
  await page.locator('#accCode').fill('123456');
  await expect(page.locator('#accTl')).toHaveText('Mon compte');
  await page.locator('#accX').click();
  await expect(page.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Reprendre la partie/);
  sansErreur(journal);
});

test('supprimer son compte : il faut taper SUPPRIMER ; compte, profil, parties et coups sont effacés de la base', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('adieu@test.invalid', { pseudo: 'Adieu' });
  const autre = await faux.compte('reste@test.invalid', { pseudo: 'Reste' });
  for (const j of [moi, autre.id]) {
    const pid = (await faux.sql(`insert into public.parties (joueur, parcours, depart, trou_debut, debut, total, trous, scores)
      values ($1, 'phare', 'white', 1, now(), 4, 1, '{4}') returning id`, [j]))[0].id;
    await faux.sql(`insert into public.coups (partie, trou, numero, genre, lat, lon) values ($1, 1, 1, 'coup', 43.49, -1.54)`, [pid]);
  }
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirCompte(page);
  await page.locator('#accDel').click();
  await expect(page.locator('#accDelOk')).toBeDisabled();
  await page.locator('#accDelTx').fill('supprimer');
  await expect(page.locator('#accDelOk')).toBeEnabled();
  await page.locator('#accDelOk').click();
  await expect(page.locator('.accMsg')).toHaveText('Votre compte a été supprimé.');
  const n = async (q, v) => (await faux.sql(q, v))[0].n;
  expect(await n('select count(*)::int n from auth.users where id = $1', [moi])).toBe(0);
  expect(await n('select count(*)::int n from public.profils where id = $1', [moi])).toBe(0);
  expect(await n('select count(*)::int n from public.parties where joueur = $1', [moi])).toBe(0);
  expect(await n('select count(*)::int n from public.coups', []), 'seuls les coups de l\'autre joueur restent').toBe(1);
  expect(await n('select count(*)::int n from public.parties where joueur = $1', [autre.id]), 'l\'autre joueur n\'est pas touché').toBe(1);
  sansErreur(journal);
});

test('partie finie sans compte, puis compte créé le jour même : la partie est rangée dans le nouveau compte', async ({ page, journal }) => {
  test.setTimeout(240_000);
  const faux = await fauxSupabase();
  await faux.brancher(page);
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  for (let n = 1; n <= 9; n++) { await jouerTrou(page, 'imperatrice', n); await page.locator('#nextTee').click(); }
  await expect(page.locator('#sheetH')).toHaveText('Partie terminée');
  // Rapport P-15 : le bouton « Devenez membre Tee Line » de fin de partie existe mais il est masqué (règle « 3C » de la feuille de style)
  await expect(page.locator('#bMem')).toBeHidden();
  await ouvrirCompte(page);
  await page.locator('#accMail').fill('nouveau@test.invalid');
  await page.locator('#accSend').click();
  await page.locator('#accCode').fill('123456');
  await expect(page.locator('#accTl')).toHaveText('Mon compte');
  const [u] = await faux.sql(`select id from auth.users where email = 'nouveau@test.invalid'`);
  await expect.poll(async () => (await parties(faux, u.id))[0]?.total, { timeout: 20000, message: 'partie invité rangée dans le compte' }).toBe(27);
  sansErreur(journal);
});

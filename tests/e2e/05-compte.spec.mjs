// Compte joueur et envoi des parties, testés contre la BASE DE TEST LOCALE (vrai schéma, vraies règles d'accès,
// vraies fonctions SQL), grâce au faux Supabase (outils/faux-supabase.mjs). Aucune donnée réelle, aucun e-mail envoyé :
// les adresses finissent en .invalid (domaine réservé qui n'existe pas) et le code est toujours 123456.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, rapide, CHEMIN, jouerTrou, coup, gps, GOLFS } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);

// un mot de l'accueil « La ligne » : Reprendre, Espace membre (une fois connecté), Les parcours, Découvrir
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom });
// les réglages : le carré en haut à droite de l'accueil
async function ouvrirReglages(page) {
  await page.goto(CHEMIN);
  await page.locator('#pick .acctBtn').first().click();
  await expect(page.locator('#acc')).toBeVisible();
}
// la page du compte : le nom du joueur, dans les réglages
async function ouvrirCompte(page) {
  await ouvrirReglages(page);
  await page.locator('#accMoi').click();
  await expect(page.locator('#accOut')).toBeVisible();
}
// se connecter depuis les réglages déjà ouverts : adresse, puis code reçu « par e-mail »
async function seConnecter(page, adresse, code = '123456') {
  await page.locator('#accIn').click();
  await page.locator('#accMl').click();
  await page.locator('#accMail').fill(adresse);
  await page.locator('#accSend').click();
  await page.locator('#accCode').fill(code);
}
// « Statistiques », puis la partie, puis « Voir les coups »
async function ouvrirPartie(page, id) {
  await mot(page, 'Statistiques').click();
  await page.locator('#pickMb .mbSt[data-v="pa"]').click(); // le sujet « Parties » s'ouvre sur le fil
  const ligne = page.locator(`#pickMb .mbP[data-a="partie"][data-v="${id}"]`);
  await expect(ligne).toBeVisible();
  if (await ligne.getAttribute('aria-expanded') !== 'true') await ligne.click();
  await page.locator(`#pickMb [data-a="coups"][data-v="${id}"]`).click();
  await expect(page.locator('#mp')).toBeVisible();
}
const enFile = page => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('tee.envoi.v1') || '{}')));
// l'avertissement « envoi partie » dans la console est normal quand le serveur est en panne ou refuse une partie
const sansAvertissementEnvoi = j => { const c = j.console.filter(t => !/envoi partie|effacer partie/.test(t)); j.console.length = 0; j.console.push(...c); };
const parties = (faux, joueur) => faux.sql('select id, joueur, parcours, total, trous, scores, fin from public.parties where joueur = $1', [joueur]);

test('créer un compte : e-mail, code à 6 chiffres, pseudo tiré de l\'adresse ; mauvais code expliqué en français', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  await faux.brancher(page);
  await ouvrirReglages(page);
  await page.locator('#accIn').click();
  await page.locator('#accMl').click();
  await page.locator('#accMail').fill('lea.martin');
  await page.locator('#accSend').click();
  await expect(page.locator('.accMsg')).toHaveText('Adresse e-mail invalide.');
  expect(faux.journal.emails, 'une adresse mal écrite n\'envoie rien').toEqual([]);
  await page.locator('#accMail').fill('lea.martin@test.invalid');
  await page.locator('#accSend').click();
  await expect(page.locator('#accTl')).toHaveText('Code envoyé');
  await expect(page.locator('#accBody')).toContainText('lea.martin@test.invalid');
  expect(faux.journal.emails, 'demande de code (aucun e-mail réellement envoyé)').toEqual(['lea.martin@test.invalid']);
  await page.locator('#accCode').fill('000000');
  await expect(page.locator('.accMsg')).toHaveText('Code incorrect ou expiré.');
  await page.locator('#accCode').fill('123456');
  await expect(page.locator('#accTl')).toHaveText('Réglages');
  await expect(page.locator('#accMoi'), 'lot 162 : le bouton entier ne porte que son mot').toHaveText('Profil');
  await page.locator('#accMoi').click(); await expect(page.locator('#accTl')).toHaveText('Profil');
  await expect(page.locator('#accBody'), 'le statut se lit dans la page « Profil »').toContainText('Membre');
  await page.locator('#accFil').click(); await expect(page.locator('#accTl')).toHaveText('Réglages');
  const [u] = await faux.sql(`select u.id, p.pseudo, p.type_compte::text t from auth.users u join public.profils p on p.id = u.id where u.email = 'lea.martin@test.invalid'`);
  expect(u, 'compte et profil créés dans la base').toMatchObject({ pseudo: 'Lea', t: 'gratuit' });
  // l'accueil a maintenant « Statistiques », sous « Parcours »
  await page.locator('#accX').click();
  await expect.poll(() => page.locator('#pickList .hL').evaluateAll(n => n.map(e => e.getAttribute('aria-label')))).toEqual(['Parcours', 'Statistiques', 'Découvrir']);
  sansErreur(journal);
});

test('« Signaler un problème » : le message arrive dans la base avec le parcours ouvert et la version de l\'app', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('retour@test.invalid', { pseudo: 'Retour' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirReglages(page);
  await page.evaluate(() => caches.open('tee-line-beta-v999').then(() => {})); // sur le site, le nom du cache dit la version (les essais n'en ont pas)
  await page.locator('#accBug').click();
  await expect(page.locator('#accBugT'), 'le sujet d\'abord').toHaveCount(0);
  await page.locator('[data-sj="parcours"]').click(); await page.locator('[data-sj=""]').click(); await page.locator('[data-sj="bug"]').click(); // on peut changer de sujet
  await expect(page.locator('#accBugS button')).toHaveCount(1);
  await page.locator('#accBugT').fill('Test : le drapeau du 7 est mal placé');
  await page.locator('#accBugOk').click();
  await expect(page.locator('.accMsg')).toHaveText('Merci, c’est envoyé.');
  expect(await faux.sql('select auteur, texte, contexte from public.retours')).toEqual([{ auteur: moi, texte: 'Bug : Test : le drapeau du 7 est mal placé', contexte: expect.stringMatching(/^iPhone OS [\d.]+ · tee-line-beta-v999$/) }]);
  sansErreur(journal);
});

test('partie jouée en étant connecté : elle arrive dans la base avec chaque coup, puis l\'espace membre permet de la supprimer pour de bon', async ({ page, journal }) => {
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
  // Espace membre → la partie → « Voir les coups » → la supprimer
  await page.goto(CHEMIN);
  await expect(mot(page, 'Reprendre la partie')).toBeVisible(); // la partie n'est pas finie
  await ouvrirPartie(page, p.id);
  await expect(page.locator('#mp .mpRow')).toHaveCount(2);
  await page.locator('#mpDelA').click();
  await page.locator('#mpDelOk').click();
  await expect(page.locator('#mp')).toBeHidden();
  await expect(page.locator('#pickMb .mbP[data-a="partie"]')).toHaveCount(0);
  await expect.poll(async () => (await parties(faux, moi)).length).toBe(0);
  expect((await faux.sql('select count(*)::int n from public.coups'))[0].n, 'les coups partent avec la partie').toBe(0);
  // elle se jouait encore sur ce téléphone : « Reprendre » ne la propose plus, elle ne peut donc pas revenir
  expect(await page.evaluate(k => localStorage.getItem(k), `${GOLFS.imperatrice.cle}.partie.v1`), 'partie effacée du téléphone aussi').toBeNull();
  await page.reload(); // l'app rouvre là où on était : l'espace membre, vide
  await expect(page.locator('#pickMb')).toContainText('Ta première partie s’affichera ici.');
  await page.waitForTimeout(4500); // l'app range et envoie 4 secondes après l'ouverture
  expect(await parties(faux, moi), 'rien ne revient dans la base').toEqual([]);
  await page.locator('#pickMb .filF').click(); // lot 162 : seul le rond retour ramène à l'accueil
  await expect(mot(page, 'Statistiques')).toBeVisible();
  await expect(mot(page, 'Reprendre la partie')).toHaveCount(0);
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
  await ouvrirReglages(page);
  await expect(page.locator('#accBody')).toContainText(/1 partie en attente d’envoi/);
  faux.panne = false;
  // retour dans l'app (l'iPhone repasse l'app au premier plan) : nouvel essai
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(async () => (await parties(faux, moi))[0]?.trous, { timeout: 15000 }).toBe(1);
  sansAvertissementEnvoi(journal);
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
  await expect(mot(page, 'Reprendre la partie')).toBeVisible();
  await ouvrirCompte(page);
  await page.locator('#accOut').click();
  await expect(page.locator('#accIn')).toBeVisible();
  await page.locator('#accX').click();
  await expect(mot(page, 'Parcours')).toBeVisible();
  await expect(mot(page, 'Reprendre la partie')).toHaveCount(0);
  await expect(mot(page, 'Statistiques')).toHaveCount(0);
  // reconnexion avec le code
  await page.locator('#pick .acctBtn').first().click();
  await seConnecter(page, 'deco@test.invalid');
  await expect(page.locator('#accMoi')).toContainText('Profil');
  await page.locator('#accX').click();
  await expect(mot(page, 'Reprendre la partie')).toBeVisible();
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
  await expect(page.locator('.accMsg')).toHaveText('Ton compte a été supprimé.');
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
  // lot 148 : une ligne dit que la partie s'efface, « La garder » mène au compte (e2e/29)
  await expect(page.locator('#bMem')).toBeVisible();
  await ouvrirReglages(page);
  await seConnecter(page, 'nouveau@test.invalid');
  await expect(page.locator('#accMoi')).toContainText('Profil');
  const [u] = await faux.sql(`select id from auth.users where email = 'nouveau@test.invalid'`);
  await expect.poll(async () => (await parties(faux, u.id))[0]?.total, { timeout: 20000, message: 'partie invité rangée dans le compte' }).toBe(27);
  sansErreur(journal);
});

test('une partie (ou un effacement) refusée par le serveur n\'empêche pas les suivantes de partir', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('file@test.invalid', { pseudo: 'File' });
  await faux.brancher(page);
  await connecter(page, user);
  // deux parties attendent dans le téléphone : la première est abîmée (date illisible), la seconde est bonne
  await page.addInitScript(moi => {
    if (localStorage.getItem('tee.envoi.v1')) return;
    const p = (id, debut) => ({ id, parcours: 'phare', depart: 'white', trou_debut: 1, debut, fin: null, total: 4, trous: 1, scores: [4] });
    const a = '11111111-1111-4111-8111-111111111111', b = '22222222-2222-4222-8222-222222222222';
    localStorage.setItem('tee.envoi.v1', JSON.stringify({ [a]: { owner: moi, p: p(a, 'pas une date'), c: [] }, [b]: { owner: moi, p: p(b, new Date().toISOString()), c: [] } }));
    localStorage.setItem('tee.effacees', JSON.stringify({ 'pas-un-identifiant': moi })); // et une partie à effacer que le serveur refuse aussi
  }, moi);
  await page.goto(CHEMIN);
  await expect.poll(async () => (await parties(faux, moi)).map(p => p.id), { timeout: 15000, message: 'la bonne partie est arrivée' }).toEqual(['22222222-2222-4222-8222-222222222222']);
  await expect.poll(() => enFile(page), 'la partie refusée reste gardée dans le téléphone').toEqual(['11111111-1111-4111-8111-111111111111']);
  sansAvertissementEnvoi(journal);
  sansErreur(journal);
});

test('serveur en panne, app laissée ouverte : nouvel essai après 1, puis 5, puis 15 minutes (P-18)', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('essais@test.invalid', { pseudo: 'Essais' });
  await faux.brancher(page);
  await connecter(page, user);
  await page.addInitScript(moi => {
    if (localStorage.getItem('tee.envoi.v1')) return;
    const id = '33333333-3333-4333-8333-333333333333';
    localStorage.setItem('tee.envoi.v1', JSON.stringify({ [id]: { owner: moi, p: { id, parcours: 'phare', depart: 'white', trou_debut: 1, debut: new Date().toISOString(), fin: null, total: 4, trous: 1, scores: [4] }, c: [] } }));
  }, moi);
  faux.panne = true;
  await page.clock.install();
  await page.goto(CHEMIN);
  await expect(mot(page, 'Parcours')).toBeVisible();
  const envois = () => faux.journal.appels.filter(a => a === 'rpc enregistrer_partie').length;
  // avance l'horloge de la page et laisse les réponses arriver
  const avancer = async s => { await page.clock.runFor(s * 1000); await page.waitForTimeout(400); };
  await avancer(10);
  let n = envois();
  expect(n, 'premier essai à l\'ouverture').toBeGreaterThan(0);
  for (const min of [1, 5, 15, 15]) {
    await avancer(min * 60 - 20);
    expect(envois(), `rien avant ${min} min`).toBe(n);
    await avancer(25);
    expect(envois(), `un nouvel essai après ${min} min`).toBe(++n);
  }
  expect(await enFile(page), 'la partie attend toujours').toHaveLength(1);
  faux.panne = false;
  await avancer(15 * 60 + 5);
  await expect.poll(async () => (await parties(faux, moi)).length, { message: 'partie arrivée' }).toBe(1);
  expect(await enFile(page)).toEqual([]);
  sansAvertissementEnvoi(journal);
  sansErreur(journal);
});

test('partie supprimée pendant une panne alors que son début est déjà sur le serveur : elle ne revient pas', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('oubli@test.invalid', { pseudo: 'Oubli' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  await jouerTrou(page, 'imperatrice', 1);
  await expect.poll(async () => (await parties(faux, moi))[0]?.trous, { timeout: 15000, message: 'le trou 1 est arrivé' }).toBe(1);
  const [p] = await parties(faux, moi);
  // la panne arrive pendant le trou 2 : la suite attend dans le téléphone
  faux.panne = true;
  await page.locator('#nextTee').click();
  await jouerTrou(page, 'imperatrice', 2);
  await expect.poll(() => enFile(page)).toEqual([p.id]);
  await page.goto(CHEMIN);
  await ouvrirPartie(page, p.id);
  await page.locator('#mpDelA').click();
  await page.locator('#mpDelOk').click();
  await expect(page.locator('#mp')).toBeHidden();
  await expect(page.locator('#pickMb .mbP[data-a="partie"]')).toHaveCount(0);
  expect(await parties(faux, moi), 'le serveur en a encore le début').toHaveLength(1);
  // le serveur répond de nouveau : la partie s'efface là-bas aussi, et ne se montre pas entre-temps
  faux.panne = false;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(async () => (await parties(faux, moi)).length, { timeout: 15000, message: 'effacée du serveur' }).toBe(0);
  await expect(page.locator('#pickMb .mbP[data-a="partie"]')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('tee.effacees')), 'plus rien à retenir').toBeNull();
  sansAvertissementEnvoi(journal);
  sansErreur(journal);
});

test('une partie abandonnée ne reste pas « en cours » pour toujours dans l\'espace membre', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('abandon@test.invalid', { pseudo: 'Abandon' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, 'imperatrice');
  await demarrerPartie(page);
  await jouerTrou(page, 'imperatrice', 1);
  await expect.poll(async () => (await parties(faux, moi))[0]?.trous, { timeout: 15000, message: 'partie envoyée' }).toBe(1);
  const [p] = await parties(faux, moi), ligne = page.locator(`#pickMb .mbP[data-v="${p.id}"]`);
  await page.goto(CHEMIN);
  await mot(page, 'Statistiques').click();
  await page.locator('#pickMb .mbSt[data-v="pa"]').click(); // le sujet « Parties » s'ouvre sur le fil
  await expect(ligne, 'la partie se joue encore sur ce téléphone').toContainText('Trou 2');
  await page.locator('#pickMb .filF').click(); // lot 162 : seul le rond retour ramène à l'accueil
  const abandon = page.locator('#pickList .hAb');
  await abandon.click(); await expect(page.locator('#cfmT')).toContainText('Elle restera dans tes statistiques.'); await page.locator('#cfmOk').click();
  await expect(mot(page, 'Reprendre la partie')).toHaveCount(0);
  await mot(page, 'Statistiques').click();
  await expect(ligne).toBeVisible();
  await expect(ligne, 'abandonnée : ses trous joués, plus de trou suivant').not.toContainText('Trou 2');
  expect(await parties(faux, moi), 'la partie jouée reste dans la base').toHaveLength(1);
  sansErreur(journal);
});

// Deux chemins qui passent par plusieurs écrans, ou par plusieurs personnes, contre la base de test (vraies règles d'accès) :
// - un contributeur relève un drapeau au GPS, le master le valide, un joueur sans compte joue avec le nouveau drapeau ;
// - un membre demande à devenir contributeur, le master accepte ;
// - un membre revoit sur la carte les coups d'une partie jouée : lecture seule, rien ne change.
import { test, expect, sansErreur, couperServices, ouvrirParcours, demarrerPartie, menuPartie, versLatLon, drapeau, distanceVraie, marche, gps, coup,
  dansLeTrou, distanceAffichee, jouerTrou, reprendre, rapide, CHEMIN } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom });

// un autre téléphone : ses propres réglages, sa propre mémoire, le même serveur de test
async function autreTelephone(browser, faux, user) {
  const ctx = await browser.newContext({ ...test.info().project.use, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await couperServices(ctx);
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await faux.brancher(page);
  if (user) await connecter(page, user);
  return { ctx, page, erreurs };
}
// relève le drapeau du trou en cours : quatre points GPS autour de « vrai », sur cinq secondes au lieu de vingt
async function releverDrapeau(page, id, vrai) {
  await menuPartie(page, 'edit');
  await expect(page.locator('#vGo')).toBeVisible();
  await page.locator('#vGo').click();
  for (const [x, z] of [[.6, -.4], [-.5, .5], [.3, .6], [-.4, -.7]]) { await gps(page, versLatLon(id, [vrai[0] + x, vrai[1] + z]), 3); await page.waitForTimeout(600); }
  await expect(page.locator('#vSend')).toBeVisible({ timeout: 15000 });
}

test('un drapeau relevé par un contributeur, validé par le master, arrive chez tous les joueurs', async ({ page, browser, journal }) => {
  const id = 'imperatrice', n = 1, faux = await fauxSupabase();
  const { id: sam, user } = await faux.compte('sam@test.invalid', { pseudo: 'Sam' });
  await faux.sql('update public.profils set contributeur = true, vip_depuis = now() where id = $1', [sam]);
  const chef = await faux.compte('master@test.invalid', { pseudo: 'Chef', type: 'master' });
  const ancien = drapeau(id, n), nouveau = [ancien[0] + 6, ancien[1] - 5]; // le drapeau du jour, à 7,8 m de celui de la carte
  await page.addInitScript(() => { window.__teeVipDuree = 5000; });
  await faux.brancher(page);
  await connecter(page, user);
  await gps(page, versLatLon(id, marche(id, n, 4)[0]));
  await ouvrirParcours(page, id);
  await page.locator('#vALater').click(); // « Vous êtes VIP contributeur », montré une seule fois
  await demarrerPartie(page);
  await releverDrapeau(page, id, nouveau);
  await page.locator('#vNoteIn').fill('au fond à droite');
  await page.locator('#vSend').click();
  await expect(page.locator('#vipSh .vOk')).toHaveText('Envoyé');
  const [r] = await faux.sql('select * from public.releves');
  expect(r).toMatchObject({ parcours: id, trou: n, genre: 'drapeau', couleur: '', statut: 'attente', note: 'au fond à droite' });
  expect(distanceVraie({ latitude: r.lat, longitude: r.lon }, versLatLon(id, nouveau)), 'relevé juste à 1 m près').toBeLessThan(1);
  expect(await faux.sql('select * from public.surcharges'), 'rien ne change avant la validation').toEqual([]);
  await page.locator('#vFin').click();
  await expect(page.locator('#ball'), 'retour à la partie').toBeVisible();

  // le master : accueil, bandeau, la demande, valider
  const m = await autreTelephone(browser, faux, chef.user);
  await m.page.goto(CHEMIN);
  await expect(m.page.locator('#pickVip .vBand')).toBeVisible();
  await m.page.locator('#pickVip .vBand').click();
  const demande = m.page.locator(`#vipM [data-r="${r.id}"]`);
  await expect(demande).toContainText('Sam');
  await demande.click();
  await expect(m.page.locator('#vipM')).toContainText('au fond à droite');
  await m.page.locator('#vVal').click();
  await expect.poll(async () => (await faux.sql('select * from public.surcharges')).length, { message: 'validé dans la base' }).toBe(1);

  // un joueur sans compte : la distance du 1er départ vise le nouveau drapeau, avec le serveur puis sans
  const j = await autreTelephone(browser, faux);
  const depart = versLatLon(id, marche(id, n, 5)[1]), vrai = distanceVraie(depart, { latitude: r.lat, longitude: r.lon });
  expect(Math.abs(vrai - distanceVraie(depart, versLatLon(id, ancien))), 'les deux drapeaux ne donnent pas la même distance').toBeGreaterThan(2);
  for (const panne of [false, true]) {
    faux.panne = panne;
    await gps(j.page, depart);
    if (panne) await j.page.goto(`${CHEMIN}?golf=${id}`); else await ouvrirParcours(j.page, id);
    if (panne) await reprendre(j.page); else await demarrerPartie(j.page);
    await expect.poll(async () => Math.abs(await distanceAffichee(j.page) - vrai), { message: `distance au nouveau drapeau (serveur ${panne ? 'en panne' : 'en marche'})`, timeout: 15000 }).toBeLessThanOrEqual(1);
  }
  faux.panne = false;

  // le contributeur : la réponse l'attend à l'accueil, et l'écran d'édition dit quand le drapeau a été posé
  await page.goto(CHEMIN);
  await expect(page.locator('#pickVip .vBand')).toBeVisible();
  await page.locator('#pickVip .vBand').click();
  await expect(page.locator('#vipM .vRow').first()).toContainText('Validé');
  await expect.poll(async () => (await faux.sql('select vu_le from public.releves'))[0].vu_le, { message: 'réponse vue' }).not.toBeNull();
  await page.goto(`${CHEMIN}?golf=${id}`);
  await reprendre(page);
  await menuPartie(page, 'edit');
  await expect(page.locator('#vipSh .vLn')).toContainText(/Posé (à l'instant|il y a)/);
  sansErreur(journal);
  expect([...m.erreurs, ...j.erreurs], 'erreurs JavaScript des autres téléphones').toEqual([]);
  await m.ctx.close(); await j.ctx.close();
});

test('un relevé refusé : le drapeau ne bouge pas, le contributeur lit la raison', async ({ page, browser, journal }) => {
  const id = 'imperatrice', n = 1, faux = await fauxSupabase();
  const { id: sam, user } = await faux.compte('sam2@test.invalid', { pseudo: 'Sam' });
  await faux.sql('update public.profils set contributeur = true, vip_depuis = now() where id = $1', [sam]);
  const chef = await faux.compte('master2@test.invalid', { pseudo: 'Chef', type: 'master' });
  const p = versLatLon(id, drapeau(id, n));
  await faux.sql(`insert into public.releves (auteur, parcours, trou, genre, couleur, lat, lon, precision_m, statut) values ($1, $2, $3, 'drapeau', '', $4, $5, 3, 'attente')`, [sam, id, n, p.latitude + 1e-4, p.longitude]);
  const m = await autreTelephone(browser, faux, chef.user);
  await m.page.goto(CHEMIN);
  await m.page.locator('#pickVip .vBand').click();
  await m.page.locator('#vipM [data-r]').first().click();
  await m.page.locator('#vRef').click();
  await m.page.locator('#vRfT').fill('Le GPS a sauté');
  await m.page.locator('[data-rs="Hors du green"]').click();
  await expect(m.page.locator('#vRfT'), 'choisir une raison garde le commentaire').toHaveValue('Le GPS a sauté');
  await m.page.locator('#vRfOk').click();
  await expect.poll(async () => (await faux.sql('select statut, commentaire from public.releves'))[0]).toEqual({ statut: 'refuse', commentaire: 'Hors du green : Le GPS a sauté' });
  expect(await faux.sql('select * from public.surcharges')).toEqual([]);
  await faux.brancher(page);
  await connecter(page, user);
  await page.goto(CHEMIN);
  await page.locator('#pickVip .vBand').click();
  await expect(page.locator('#vipM .vRow').first()).toContainText('Refusé');
  await expect(page.locator('#vipM')).toContainText('Hors du green : Le GPS a sauté');
  sansErreur(journal);
  expect(m.erreurs).toEqual([]);
  await m.ctx.close();
});

test('devenir contributeur : la demande arrive chez le master, qui l\'accepte ; le joueur l\'apprend, puis le master retire le statut', async ({ page, browser, journal }) => {
  const faux = await fauxSupabase();
  const { id: lou, user } = await faux.compte('lou@test.invalid', { pseudo: 'Lou' });
  const chef = await faux.compte('master3@test.invalid', { pseudo: 'Chef', type: 'master' });
  const contributeur = async () => (await faux.sql('select contributeur from public.profils where id = $1', [lou]))[0].contributeur;
  await faux.brancher(page);
  await connecter(page, user);
  await page.goto(CHEMIN);
  await page.locator('#pick .acctBtn').first().click();
  await page.locator('#accBug').click();
  await page.locator('#accCtb').click();
  await page.locator('#accCtbOk').click();
  await expect(page.locator('#accBody')).toContainText('Demande envoyée');
  expect(await contributeur(), 'rien sans l\'accord du master').toBe(false);
  // le master : ses réglages, l'espace master, les candidatures
  const m = await autreTelephone(browser, faux, chef.user);
  await m.page.goto(CHEMIN);
  await m.page.locator('#pick .acctBtn').first().click();
  await m.page.locator('#accMoi').click();
  await m.page.locator('#accVM').click();
  const cand = m.page.locator('#vipM .vCand');
  await expect(cand).toContainText('Lou');
  await cand.locator('[data-cok]').click();
  await expect(cand).toHaveCount(0);
  await expect.poll(contributeur).toBe(true);
  await page.goto(CHEMIN); // l'app rouvre là où on était, dans les réglages : l'annonce attend dessous
  await page.locator('#accX').click();
  await expect(page.locator('#vipA'), 'annonce au joueur').toContainText('VIP contributeur');
  await page.locator('#vALater').click();
  await m.page.locator(`#vipM [data-sw="${lou}"]`).click();
  await m.page.locator('#vCfOk').click();
  await expect.poll(contributeur).toBe(false);
  await expect(m.page.locator(`#vipM [data-sw="${lou}"]`)).toHaveAttribute('aria-checked', 'false');
  sansErreur(journal);
  expect(m.erreurs).toEqual([]);
  await m.ctx.close();
});

test('revoir une partie sur la carte : les bons coups, trou par trou, sans rien changer', async ({ page, journal }) => {
  const id = 'imperatrice', faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('revoir@test.invalid', { pseudo: 'Revoir' });
  await faux.brancher(page);
  await connecter(page, user);
  await ouvrirParcours(page, id);
  await demarrerPartie(page);
  await jouerTrou(page, id, 1); // trois coups
  await page.locator('#nextTee').click();
  const [, a, b, c] = marche(id, 2, 5); // quatre coups
  for (const p of [a, b, c]) { await gps(page, versLatLon(id, p)); await coup(page); }
  await dansLeTrou(page);
  await expect.poll(async () => (await faux.sql('select trous from public.parties where joueur = $1', [moi]))[0]?.trous, { timeout: 15000 }).toBe(2);
  const photo = async () => JSON.stringify([await faux.sql('select * from public.parties'), await faux.sql('select * from public.coups order by id'),
    await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /partie\.v1|envoi/.test(k))))]);
  const [p] = await faux.sql('select id from public.parties');
  await page.goto(CHEMIN);
  await mot(page, 'Statistiques').click();
  await page.locator('#pickMb .mbSt[data-v="pa"]').click(); // le sujet « Parties » s'ouvre sur le fil
  const ligne = page.locator(`#pickMb .mbP[data-a="partie"][data-v="${p.id}"]`);
  await expect(ligne).toBeVisible();
  if (await ligne.getAttribute('aria-expanded') !== 'true') await ligne.click();
  await page.locator(`#pickMb [data-a="coups"][data-v="${p.id}"]`).click();
  await expect(page.locator('#mp .mpRow')).toHaveCount(2);
  const avant = await photo();
  await page.locator('#mp .mpRow').nth(1).click();
  await expect(page.locator('body')).toHaveClass(/\breview\b/, { timeout: 60_000 });
  await expect(page.locator('#gTagT')).toHaveText(/Trou 2$/i);
  await expect(page.locator('#sVal'), 'quatre coups sur un par 3').toHaveText('4');
  await expect(page.locator('#sLab')).toHaveText('Bogey');
  for (const b of ['#ball', '#bOpt', '#holed']) await expect(page.locator(b), `lecture seule : pas de ${b}`).toBeHidden();
  await page.locator('#prevH').click();
  await expect(page.locator('#gTagT')).toHaveText(/Trou 1$/i);
  await expect(page.locator('#sVal'), 'trois coups').toHaveText('3');
  await page.locator('#nextH').click();
  await page.locator('#nextTee').click(); // le grand bouton du bas mène au trou suivant ; celui-ci n'a pas été joué
  await expect(page.locator('#gTagT')).toHaveText(/Trou 3$/i);
  await expect(page.locator('#remS')).toHaveText('trou pas fini');
  await expect(page.locator('#ball'), 'rien à marquer dans une partie revue').toBeHidden();
  await expect(page.locator('#nextTee')).toHaveText('Trou 4');
  await page.locator('#revBack').click();
  await expect(page.locator('#mp .mpRow')).toHaveCount(2, { timeout: 60_000 });
  await page.waitForTimeout(4500); // l'app range et envoie 4 secondes après l'ouverture
  expect(await photo(), 'rien n\'a changé, ni dans la base ni dans le téléphone').toBe(avant);
  sansErreur(journal);
});

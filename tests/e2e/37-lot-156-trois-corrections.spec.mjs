// Lot 156 (25 décembre) : trois corrections choisies par francois sur la page des défauts (points 18, 19 et 24).
// 18 : près du drapeau, deux putts à moins de 5 m l'un de l'autre ne posent plus la question « Une balle est déjà enregistrée ici. »
// 19 : quand on glisse une ligne de la liste pour l'étoile, le nom du parcours reste à sa place.
// 24 : si le serveur refuse la connexion, l'app le dit : « Connexion perdue. Ta partie est gardée. »
//      Ajout (choix de francois, 25 déc., 22 h 36 : « Question et « Me reconnecter » ») : la phrase porte le bouton « Me reconnecter »,
//      et « Départ » pose la question « Nouvelle partie » avant de remplacer une partie gardée.
import { randomUUID } from 'node:crypto';
import { test, expect, rapide, CHEMIN, GOLFS, versLatLon, marche, drapeau, gps, coup, dansLeTrou, reprendre, ouvrirParcours, demarrerPartie, etatPartie, sansBulleAuto, sansErreur } from '../outils/aide.mjs';
test.use(rapide);
const P = marche('phare', 1, 9), PIN = drapeau('phare', 1);
const aller = (page, p) => gps(page, versLatLon('phare', p));
const coups = async page => ((await etatPartie(page, 'phare')).shots[1] || []).length;

test('18 : sur le green, un putt de 3 m est compté sans question, et le trou se finit avec le bon compte', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
  await aller(page, P[4]); await coup(page); expect(await coups(page)).toBe(1);
  await aller(page, [PIN[0] + 6, PIN[1]]); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/, { timeout: 8000 });
  await coup(page); expect(await coups(page), 'la balle posée à 6 m du drapeau').toBe(2);
  await aller(page, [PIN[0] + 3, PIN[1]]);
  await coup(page); expect(await coups(page), 'le putt resté à 3 m est compté tout de suite').toBe(3);
  await expect(page.locator('#toast'), 'aucune question').toBeHidden();
  await coup(page); expect(await coups(page), 'un putt qui n\'a presque pas bougé aussi').toBe(4);
  await expect(page.locator('#toast')).toBeHidden();
  await dansLeTrou(page);
  const G = await etatPartie(page, 'phare'); expect(G.done?.[1]).toBeTruthy(); expect(G.strokes[1], 'quatre balles posées, puis dans le trou').toBe(5);
  sansErreur(journal);
});

for (const [l, h] of [[320, 568], [393, 852]]) test.describe(`liste, ${l} × ${h}`, () => {
  test.use({ viewport: { width: l, height: h } });
  test('19 : on glisse une ligne, le nom reste à sa place, l\'étoile entre par la droite et range le parcours en favori', async ({ page, journal }) => {
    await page.goto(CHEMIN); await page.locator('#pickList [data-act="all"]').click();
    const ligne = page.locator('#pickAll .hRow[data-g]').filter({ visible: true }).first(); await expect(ligne).toBeVisible();
    const id = await ligne.getAttribute('data-g'), nom = ligne.locator('.hN b'), place = () => nom.evaluate(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });
    const p0 = await place(), b = await ligne.boundingBox(), y = b.y + b.height / 2;
    await page.mouse.move(b.x + 200, y); await page.mouse.down(); await page.mouse.move(b.x + 160, y, { steps: 6 });
    expect(await place(), 'pendant le glissement').toEqual(p0);
    await page.mouse.move(b.x + 120, y, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(400);
    expect(await place(), 'ligne ouverte').toEqual(p0);
    expect(await nom.evaluate(e => e.getBoundingClientRect().left >= 0 && e.scrollWidth <= e.clientWidth + 1), 'le nom est entier').toBe(true);
    const etoile = page.getByRole('button', { name: 'Ajouter aux favoris' }).filter({ visible: true }).first(), E = await etoile.boundingBox();
    expect(E.x + E.width, 'l\'étoile est entière dans l\'écran').toBeLessThanOrEqual(l + 0.5); expect(E.width).toBeGreaterThanOrEqual(44);
    await etoile.click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tee.favoris') || '[]'))).toEqual([id]);
    await expect(page.locator('#pickAll')).toContainText(/Favoris/i);
    sansErreur(journal);
  });
});

/* ---------- 24 : la connexion refusée par le serveur. La VRAIE bibliothèque de connexion (vendor/supabase.js), des réponses inventées : rien ne sort du banc. ---------- */
const cle = `${GOLFS.phare.cle}.partie.v1`, REF = 'pprrexxjizskuwvkaoar', PHRASE = 'Connexion perdue. Ta partie est gardée.';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
// un membre inventé, avec une partie à lui sur Le Phare ; « age » : depuis combien de secondes sa connexion a expiré (négatif : encore bonne)
async function membre(page, age = 3600, nc = 0) {
  const id = randomUUID(), exp = Math.floor(Date.now() / 1000) - age, user = { id, aud: 'authenticated', role: 'authenticated', email: 'lea@test.invalid', is_anonymous: false, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' };
  const s = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated' })}.x`, refresh_token: 'invente', token_type: 'bearer', expires_in: 3600, expires_at: exp, user };
  const g = { start: 1, nb: 18, i: 0, strokes: nc ? { 1: nc } : {}, shots: nc ? { 1: P.slice(1, 1 + nc).map(([x, z]) => [x, z, '']) } : {}, done: {}, tee: 'yellow', id: randomUUID(), owner: id, t0: Date.now() - 6e5, vu: Date.now() - 6e4, col: '#3ba7ff' };
  await page.addInitScript(([k, g, ref, s, id]) => { if (sessionStorage.getItem('pose')) return; sessionStorage.setItem('pose', '1');
    localStorage.setItem(k, JSON.stringify(g)); localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(s)); localStorage.setItem('tee.membre', '1');
    localStorage.setItem('tee.profil', JSON.stringify({ id, type: 'gratuit', pseudo: 'Léa', vip: false, anon: false })); }, [cle, g, REF, s, id]);
  return { id, g, s };
}
const profil = page => page.evaluate(() => JSON.parse(localStorage.getItem('tee.profil') || 'null'));
const ENTETES = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
// le serveur répond, et refuse de renouveler la connexion (comme après un changement de mot de passe, ou un compte fermé ailleurs)
const refuser = context => context.route(/supabase\.co/, r => { const u = r.request().url();
  if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: ENTETES });
  if (/auth\/v1\/token/.test(u)) return r.fulfill({ status: 400, headers: ENTETES, contentType: 'application/json', body: JSON.stringify({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }) });
  return r.fulfill({ status: 200, headers: ENTETES, contentType: 'application/json', body: '[]' }); });
// la même réponse, mais retenue : le joueur a le temps d'entrer dans sa partie avant que le serveur ne refuse. Rend la fonction qui laisse partir la réponse.
async function refuserPlusTard(context) { let partir; const porte = new Promise(r => { partir = r; });
  await context.route(/supabase\.co/, async r => { const u = r.request().url();
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: ENTETES });
    if (/auth\/v1\/token/.test(u)) { await porte; return r.fulfill({ status: 400, headers: ENTETES, contentType: 'application/json', body: JSON.stringify({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }) }); }
    return r.fulfill({ status: 200, headers: ENTETES, contentType: 'application/json', body: '[]' }); });
  return partir; }
// le refus du serveur s'écrit dans la console du navigateur (« status of 400 ») : c'est l'essai lui-même, pas une erreur de l'app
const sansErreurHors400 = j => { expect(j.erreurs, 'erreurs JavaScript de la page').toEqual([]); expect(j.console.filter(t => t.startsWith('[error]') && !/status of 400/.test(t)), 'erreurs dans la console').toEqual([]); };

test('24 : la connexion est refusée à l\'ouverture : l\'écran de départ le dit, et la partie reste dans le téléphone', async ({ page, context, journal }) => {
  test.setTimeout(90000);
  const { g } = await membre(page); await refuser(context);
  await ouvrirParcours(page, 'phare');
  await expect(page.locator('#toast')).toBeVisible({ timeout: 45000 }); await expect(page.locator('#toast')).toContainText(PHRASE);
  expect(await profil(page), 'le téléphone n\'est plus connecté').toBeNull();
  await expect(page.locator('#resume'), 'la partie du membre n\'est plus proposée').toBeHidden();
  expect(JSON.parse(await page.evaluate(k => localStorage.getItem(k), cle))?.id, 'mais elle est gardée').toBe(g.id);
  sansErreurHors400(journal);
});

test('24 : la connexion est refusée en pleine partie : retour à l\'écran de départ, avec la phrase', async ({ page, context, journal }) => {
  test.setTimeout(150000);
  const { g } = await membre(page), repondre = await refuserPlusTard(context);
  await gps(page, versLatLon('phare', P[2]));
  await page.goto(CHEMIN);
  await page.locator('#pickList [data-r]').first().click(); // « Reprendre », sur l'accueil : le serveur n'a pas encore répondu
  await expect(page.locator('body')).toHaveClass(/\bgame\b/, { timeout: 60000 }); await expect(page.locator('#load')).toHaveCount(0, { timeout: 60000 });
  await expect(page.locator('#ball')).toBeVisible(); await coup(page);
  repondre(); // le serveur répond enfin : il ne veut plus de cette connexion
  await expect(page.locator('body')).toHaveClass(/\bmenu\b/, { timeout: 45000 });
  await expect(page.locator('#toast')).toBeVisible(); await expect(page.locator('#toast')).toContainText(PHRASE);
  await expect(page.locator('#start')).toBeVisible();
  expect(await profil(page), 'le téléphone n\'est plus connecté').toBeNull();
  const e = JSON.parse(await page.evaluate(k => localStorage.getItem(k), cle)); expect(e?.id, 'la partie est gardée').toBe(g.id); expect(e.shots[1], 'avec son coup').toHaveLength(1);
  sansErreurHors400(journal);
});

test('24 : la connexion est refusée sur l\'accueil : la phrase attend l\'écran de départ du parcours où la partie est cachée', async ({ page, context, journal }) => {
  test.setTimeout(120000);
  const { g } = await membre(page); await refuser(context);
  await page.goto(CHEMIN);
  await expect.poll(() => profil(page), { timeout: 45000 }).toBeNull();
  await page.waitForTimeout(1200); await expect(page.locator('#toast'), 'rien sur l\'accueil').toBeHidden();
  await page.locator('#pickList [data-act="all"]').click();
  await page.locator('#pickAll input').first().fill('Phare');
  await page.locator('#pickAll .hRow[data-g="phare"]').filter({ visible: true }).first().click();
  await expect(page.locator('#start')).toBeVisible({ timeout: 60000 });
  await expect(page.locator('#toast')).toBeVisible({ timeout: 45000 }); await expect(page.locator('#toast')).toContainText(PHRASE);
  await expect(page.locator('#resume')).toBeHidden();
  expect(JSON.parse(await page.evaluate(k => localStorage.getItem(k), cle))?.id, 'la partie est gardée').toBe(g.id);
  sansErreurHors400(journal);
});

test('24 : « Se déconnecter » ne dit pas « Connexion perdue »', async ({ page, journal }) => {
  await membre(page, -3000); // connexion encore bonne pendant 50 minutes
  await page.goto(CHEMIN);
  await page.locator('.acctBtn').first().click();
  await page.locator('#acc').getByRole('button', { name: /^Profil/ }).click();
  await page.locator('#accOut').click({ timeout: 30000 });
  await expect.poll(async () => (await profil(page))?.id, { timeout: 45000 }).toBeUndefined();
  await page.waitForTimeout(800);
  expect(await page.locator('#toast').evaluate(e => e.hidden || !e.textContent.includes('Connexion perdue')), 'aucune phrase de connexion perdue').toBe(true);
  sansErreur(journal);
});

/* ---------- 24, l'ajout : « Me reconnecter » dans la phrase, et la question avant « Départ » ---------- */
// le serveur veut bien de nouveau : un code à six chiffres ouvre la connexion du même membre
async function accepter(context, m) { await context.unroute(/supabase\.co/);
  const exp = Math.floor(Date.now() / 1000) + 3600, session = { ...m.s, access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: m.id, exp, role: 'authenticated' })}.x`, refresh_token: 'neuf', expires_at: exp };
  await context.route(/supabase\.co/, r => { const u = r.request().url(), json = o => r.fulfill({ status: 200, headers: ENTETES, contentType: 'application/json', body: JSON.stringify(o) });
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: ENTETES });
    if (/auth\/v1\/otp/.test(u)) return json({});
    if (/auth\/v1\/(verify|token)/.test(u)) return json(session);
    if (/auth\/v1\/user/.test(u)) return json(session.user);
    if (/rest\/v1\/profils/.test(u)) return json([{ pseudo: 'Léa', type_compte: 'gratuit', contributeur: false, vip_depuis: null }]);
    return json([]); }); }
const gardee = async page => JSON.parse(await page.evaluate(k => localStorage.getItem(k), cle));

test('24 : « Me reconnecter », dans la phrase, ouvre « Se connecter » ; reconnecté, la partie revient sur l\'écran de départ', async ({ page, context, journal }) => {
  test.setTimeout(150000);
  const m = await membre(page, 3600, 2); await refuser(context);
  await ouvrirParcours(page, 'phare');
  await expect(page.locator('#toast')).toBeVisible({ timeout: 45000 }); await expect(page.locator('#toastT')).toHaveText(PHRASE);
  const bouton = page.locator('#toastB'); await expect(bouton).toBeVisible(); await expect(bouton).toHaveText('Me reconnecter');
  const B = await bouton.boundingBox(); expect(B.height, 'un bouton assez haut pour le doigt').toBeGreaterThanOrEqual(44);
  await expect(page.locator('#resume'), 'la partie est cachée').toBeHidden();
  await accepter(context, m);
  await bouton.click();
  await expect(page.locator('#acc')).toBeVisible(); await expect(page.locator('#accTl'), 'la page « Se connecter », celle d\'un membre déjà connu du téléphone').toHaveText('Se connecter');
  await expect(page.locator('#toast'), 'la phrase s\'en va avec le toucher').toBeHidden();
  await page.locator('#accMl').click(); await page.locator('#accMail').fill('lea@test.invalid'); await page.locator('#accSend').click();
  await page.locator('#accCode').fill('123456');
  // la connexion est faite : l'app propose Face ID à qui ne l'a pas encore, comme après toute connexion par e-mail
  const plusTard = page.locator('#accLater'); await expect.poll(async () => (await plusTard.isVisible()) || (await page.locator('#acc').isHidden()), { timeout: 45000 }).toBe(true);
  if (await plusTard.isVisible()) await plusTard.click();
  await expect(page.locator('#acc'), 'la page de connexion se referme').toBeHidden({ timeout: 45000 });
  await expect(page.locator('#resume'), 'la partie est revenue').toBeVisible({ timeout: 30000 });
  expect((await profil(page))?.id, 'le même membre').toBe(m.id);
  const e = await gardee(page); expect(e.id, 'la même partie').toBe(m.g.id); expect(e.strokes[1], 'avec ses coups').toBe(2);
  sansErreurHors400(journal);
});

test('24 : « Me reconnecter » puis la page refermée sans se connecter : la partie reste gardée, et « Départ » pose la question', async ({ page, context, journal }) => {
  test.setTimeout(150000);
  const m = await membre(page, 3600, 2); await refuser(context);
  await ouvrirParcours(page, 'phare');
  await expect(page.locator('#toastB')).toBeVisible({ timeout: 45000 });
  await page.locator('#toastB').click(); await expect(page.locator('#acc')).toBeVisible();
  await page.locator('#accX').click(); await expect(page.locator('#acc')).toBeHidden({ timeout: 15000 });
  await expect(page.locator('body')).toHaveClass(/\bmenu\b/); await expect(page.locator('#start')).toBeVisible(); await expect(page.locator('#resume')).toBeHidden();
  await page.waitForTimeout(1200); await expect(page.locator('#toast'), 'la phrase ne se redit pas').toBeHidden();
  expect((await gardee(page))?.id, 'la partie gardée est toujours dans le téléphone').toBe(m.g.id);
  await page.locator('#start').click();
  await expect(page.locator('#cfmT')).toContainText('Une partie gardée attend ta reconnexion (trou 1, 2 coups).');
  await page.locator('#cfmNo').click(); expect((await gardee(page))?.id).toBe(m.g.id);
  sansErreurHors400(journal);
});

test('24 : après la phrase, « Départ » pose la question avant de remplacer la partie gardée', async ({ page, context, journal }) => {
  test.setTimeout(150000);
  const m = await membre(page, 3600, 2); await refuser(context);
  await ouvrirParcours(page, 'phare');
  await expect(page.locator('#toast')).toBeVisible({ timeout: 45000 }); await expect(page.locator('#toastT')).toHaveText(PHRASE);
  await page.locator('#start').click();
  const q = page.locator('#cfm'); await expect(q).toBeVisible(); await expect(q.locator('#cfmH')).toHaveText('Nouvelle partie');
  await expect(q.locator('#cfmT')).toHaveText('Une partie gardée attend ta reconnexion (trou 1, 2 coups). La remplacer par une nouvelle partie ? Tu ne pourras plus la reprendre.');
  await q.locator('#cfmNo').click(); await expect(q).toBeHidden();
  await expect(page.locator('body'), '« Annuler » : on reste sur l\'écran de départ').toHaveClass(/\bmenu\b/);
  expect((await gardee(page))?.id, 'et la partie gardée est toujours là').toBe(m.g.id);
  await expect(page.locator('#start')).not.toHaveClass(/\bgo\b/); // un double toucher sur « Départ » ne compte qu'une fois : sur un Mac rapide, l'essai allait plus vite que ces 0,45 seconde
  await page.locator('#start').click(); await expect(q).toBeVisible(); await q.locator('#cfmOk').click();
  await expect(page.locator('body'), '« Oui, recommencer » : la nouvelle partie démarre').toHaveClass(/\bgame\b/, { timeout: 30000 });
  const e = await gardee(page); expect(e.id, 'une autre partie').not.toBe(m.g.id); expect(e.owner ?? null, 'sans compte').toBeNull();
  sansErreurHors400(journal);
});

test('24 : une partie gardée sans aucun coup est remplacée sans question, comme une partie visible', async ({ page, context, journal }) => {
  test.setTimeout(120000);
  const m = await membre(page); await refuser(context);
  await ouvrirParcours(page, 'phare');
  await expect(page.locator('#toast')).toBeVisible({ timeout: 45000 });
  await page.locator('#start').click();
  await expect(page.locator('body')).toHaveClass(/\bgame\b/, { timeout: 30000 }); await expect(page.locator('#cfm')).toBeHidden();
  expect((await gardee(page)).id).not.toBe(m.g.id);
  sansErreurHors400(journal);
});

test('24 : après « Se déconnecter » aussi, « Départ » demande avant de remplacer la partie gardée (sans la phrase)', async ({ page, journal }) => {
  test.setTimeout(120000);
  const m = await membre(page, -3000, 3); // connexion encore bonne pendant 50 minutes
  await page.goto(CHEMIN);
  await page.locator('.acctBtn').first().click();
  await page.locator('#acc').getByRole('button', { name: /^Profil/ }).click();
  await page.locator('#accOut').click({ timeout: 30000 });
  await expect.poll(async () => (await profil(page))?.id, { timeout: 45000 }).toBeUndefined();
  await ouvrirParcours(page, 'phare');
  await expect(page.locator('#start')).toBeVisible({ timeout: 60000 }); await expect(page.locator('#resume')).toBeHidden();
  await page.waitForTimeout(1200); expect(await page.locator('#toast').evaluate(e => e.hidden || !e.textContent.includes('Connexion perdue')), 'pas de phrase : il s\'est déconnecté lui-même').toBe(true);
  await page.locator('#start').click();
  await expect(page.locator('#cfmT')).toHaveText('Une partie gardée attend ta reconnexion (trou 1, 3 coups). La remplacer par une nouvelle partie ? Tu ne pourras plus la reprendre.');
  await page.locator('#cfmNo').click();
  expect((await gardee(page))?.id, 'la partie gardée est toujours là').toBe(m.g.id);
  sansErreur(journal);
});

// Un membre joue sur un golf sans réseau, et sa connexion a plus d'une heure : la bibliothèque de connexion ne peut pas la renouveler.
// Ici c'est la VRAIE bibliothèque (vendor/supabase.js), pas le faux serveur : c'est elle qui répond « aucune session » quand le réseau manque.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, rapide, CHEMIN, GOLFS, ouvrirParcours, etatPartie, gps, versLatLon, marche, coup, reprendre } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'imperatrice', cle = `${GOLFS[ID].cle}.partie.v1`, REF = 'pprrexxjizskuwvkaoar';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
// une connexion inventée, telle que la bibliothèque la range ; « age » : depuis combien de secondes elle a expiré
async function membre(page, age = 3600) {
  const id = randomUUID(), exp = Math.floor(Date.now() / 1000) - age, user = { id, aud: 'authenticated', role: 'authenticated', email: 'lea@test.invalid', is_anonymous: false, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' };
  const s = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated' })}.x`, refresh_token: 'invente', token_type: 'bearer', expires_in: 3600, expires_at: exp, user };
  const g = { start: 1, nb: 18, i: 0, strokes: {}, shots: {}, done: {}, tee: 'yellow', id: randomUUID(), owner: id, t0: Date.now() - 6e5, vu: Date.now() - 6e4, col: '#3ba7ff' };
  await page.addInitScript(([k, g, ref, s, id]) => { if (sessionStorage.getItem('pose')) return; sessionStorage.setItem('pose', '1');
    localStorage.setItem(k, JSON.stringify(g)); localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(s)); localStorage.setItem('tee.membre', '1');
    localStorage.setItem('tee.profil', JSON.stringify({ id, type: 'gratuit', pseudo: 'Léa', vip: false, anon: false })); }, [cle, g, REF, s, id]);
  return { id, g, s };
}
const profil = page => page.evaluate(() => JSON.parse(localStorage.getItem('tee.profil') || 'null'));

test('sans réseau, connexion expirée : le membre reste connecté et sa partie continue', async ({ page, journal }) => {
  test.setTimeout(120000);
  const { id, g } = await membre(page);
  await gps(page, versLatLon(ID, marche(ID, 1, 4)[1]));
  await ouvrirParcours(page, ID);
  await reprendre(page);
  await coup(page);
  // la bibliothèque insiste une trentaine de secondes avant de rendre sa réponse
  await page.waitForTimeout(40000);
  expect((await profil(page))?.id, 'toujours connecté').toBe(id);
  await expect(page.locator('#ball'), 'la partie est toujours à l\'écran').toBeVisible();
  const e = await etatPartie(page, ID); expect(e.id).toBe(g.id); expect(e.shots[1]).toHaveLength(1);
  expect(await page.evaluate(ref => !!localStorage.getItem(`sb-${ref}-auth-token`), REF), 'la connexion est gardée pour le retour du réseau').toBe(true);
  sansErreur(journal);
});

test('sans réseau, « Se déconnecter » déconnecte vraiment ce téléphone', async ({ page, journal }) => {
  const { id } = await membre(page, -3000); // connexion encore bonne pendant 50 minutes
  await page.goto(CHEMIN);
  await page.locator('.acctBtn').first().click();
  await page.locator('#acc').getByRole('button', { name: /^Profil/ }).click();
  await page.locator('#accOut').click({ timeout: 30000 });
  await expect.poll(async () => (await profil(page))?.id, { timeout: 45000 }).toBeUndefined();
  expect(await page.evaluate(ref => localStorage.getItem(`sb-${ref}-auth-token`), REF)).toBeNull();
  sansErreur(journal);
});

test('le réseau revient : la connexion se renouvelle et la partie part au serveur', async ({ page, context, journal }) => {
  test.setTimeout(120000);
  const { id, g, s } = await membre(page);
  await gps(page, versLatLon(ID, marche(ID, 1, 4)[1]));
  await ouvrirParcours(page, ID); await reprendre(page); await coup(page);
  await page.waitForTimeout(35000);
  // le serveur répond de nouveau (réponses inventées : rien ne sort du banc)
  const recus = [], exp = Math.floor(Date.now() / 1000) + 3600, entetes = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await context.route(/supabase\.co/, r => { const u = r.request().url(), rep = o => r.fulfill({ status: 200, headers: entetes, contentType: 'application/json', body: JSON.stringify(o) });
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: entetes });
    if (/auth\/v1\/token/.test(u)) return rep({ ...s, access_token: s.access_token + 'y', refresh_token: 'neuf', expires_at: exp });
    if (/enregistrer_partie/.test(u)) { recus.push(r.request().postDataJSON()); return rep(null); }
    if (/profils/.test(u)) return rep([{ pseudo: 'Léa', type_compte: 'gratuit', contributeur: false, vip_depuis: null }]);
    return rep([]); });
  await page.waitForTimeout(61000 - 35000); // après un échec, la bibliothèque patiente un peu avant de redemander
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect.poll(() => recus.at(-1)?.p?.id, { timeout: 30000 }).toBe(g.id);
  expect((await profil(page))?.id).toBe(id);
  await expect(page.locator('#ball')).toBeVisible();
  sansErreur(journal);
});

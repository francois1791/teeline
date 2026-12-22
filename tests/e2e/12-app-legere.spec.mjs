// L'app iPhone (ou Android) légère : elle n'emporte que quelques parcours ; les autres sont téléchargés sur le site
// à leur première ouverture, puis gardés dans le téléphone (beta/fichiers.js). Constat P-24 du rapport.
//
// Comment on imite l'app ici, sans iPhone :
// - un faux « Capacitor » (le pont entre la page et le téléphone) dit à la page qu'elle tourne dans l'app ;
// - les fichiers de parcours que l'app n'emporte pas sont refusés : erreur sur iPhone, réponse 404 sur Android.
//   La liste des fichiers emportés est celle de beta/bascule.py (CACHE), la même que celle de la future app ;
// - le site https://teeline.eu est joué par les fichiers du dépôt, avec l'en-tête qui autorise une autre origine à les lire.
//   Aucune demande ne part vers le vrai site.
// Ce que ces essais ne prouvent pas : que le vrai site envoie bien cet en-tête, et que le vrai iPhone garde bien les copies.
// Les deux se vérifient sur l'iPhone (voir le rapport, « À tester par François »).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test, expect, sansErreur, ouvrirParcours, ouvrirAccueil, demarrerPartie, versLatLon, marche, gps, distanceAffichee, rapide, DEPOT, catalogue } from '../outils/aide.mjs';

// Ces essais visent l'app qui sait télécharger un parcours. Une copie plus ancienne de l'app n'a pas beta/fichiers.js :
// les essais sont alors sautés. Pour tester une autre copie : TEE_APP=/chemin npx playwright test e2e/12-app-legere.spec.mjs --project=chromium
const A_LA_DEMANDE = fs.existsSync(path.join(DEPOT, 'beta', 'fichiers.js'));
test.skip(!A_LA_DEMANDE, 'cette copie de l\'app ne télécharge pas encore les parcours à la demande (beta/fichiers.js absent)');
test.use(rapide);

const SITE = 'https://teeline.eu';
// ce que l'app emporte : la liste CACHE de beta/bascule.py
const EMPORTES = A_LA_DEMANDE ? new Set(JSON.parse(execFileSync('python3', ['-B', '-c', `
import importlib.util, json
s = importlib.util.spec_from_file_location('b', ${JSON.stringify(path.join(DEPOT, 'beta', 'bascule.py'))})
m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
print(json.dumps(m.CACHE))`], { encoding: 'utf8' }))) : new Set();
const duParcours = p => /^(data[^/]*\.json|traces\/|lidar\/)/.test(p);
const C = A_LA_DEMANDE ? catalogue() : {};
// les fichiers d'un parcours, tels que l'app les demande : ses données et sa carte LiDAR. Le dossier garde en plus dem_mesh.f32 (4 octets) et
// greenbook.json pour les apps installées avant la bêta v119 ; celle-ci ne les lit pas (pas plus que les tracés traces/*.svg)
const CARTE = ['ao.png', 'bunkers.json', 'canopy_vec.json', 'contours.json', 'hachures.json', 'labels.json', 'relief.bin'];
const fichiersDe = id => [`/${C[id].file}`, ...CARTE.map(f => `/lidar/${id}/${f}`)].sort();
const VERSION = A_LA_DEMANDE ? fs.readFileSync(path.join(DEPOT, 'beta', 'sw.js'), 'utf8').match(/const C='([^']+)'/)[1] : '';
// un parcours que l'app n'emporte pas du tout, et un parcours dont elle n'emporte que les données (pas la carte LiDAR)
const AILLEURS = Object.keys(C).find(id => C[id].lidar && !EMPORTES.has(C[id].file));
const A_MOITIE = Object.keys(C).find(id => C[id].lidar && EMPORTES.has(C[id].file) && !EMPORTES.has(`lidar/${id}/ao.png`));
const JAMAIS = Object.keys(C).filter(id => C[id].lidar && !EMPORTES.has(C[id].file))[1];

// Monte la fausse app. Rend un petit tableau de bord : reseau (le site répond ou non), version (celle que le site annonce),
// demandes (ce que l'app a demandé au site), remplace (réponses à la carte : un nombre = code d'erreur, un texte = contenu).
async function appLegere(context, baseURL, plateforme = 'ios') {
  const S = { reseau: true, version: null, demandes: [], remplace: {} };
  await context.addInitScript(p => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => p, Plugins: {} }; }, plateforme);
  const origine = new URL(baseURL).origin;
  await context.route(u => u.origin === origine && duParcours(u.pathname.slice(1)) && !EMPORTES.has(u.pathname.slice(1)),
    r => plateforme === 'android' ? r.fulfill({ status: 404, contentType: 'text/plain', body: '404' }) : r.abort('failed'));
  await context.route(`${SITE}/**`, r => {
    const p = new URL(r.request().url()).pathname;
    S.demandes.push(p);
    if (!S.reseau) return r.abort('internetdisconnected');
    const cors = { 'access-control-allow-origin': '*', 'cache-control': 'max-age=600' };
    const f = path.join(DEPOT, p), autre = S.remplace[p];
    if (typeof autre === 'number') return r.fulfill({ status: autre, headers: cors, contentType: 'text/plain', body: String(autre) });
    if (typeof autre === 'string') return r.fulfill({ headers: cors, contentType: p.endsWith('.svg') ? 'image/svg+xml' : 'application/json', body: autre });
    if (!f.startsWith(DEPOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, headers: cors, contentType: 'text/plain', body: '404' });
    if (S.version && p.endsWith('/sw.js')) return r.fulfill({ headers: cors, contentType: 'text/javascript', body: fs.readFileSync(f, 'utf8').replace(/const C='[^']+'/, `const C='${S.version}'`) });
    return r.fulfill({ path: f, headers: cors });
  });
  return S;
}
// les copies gardées dans le téléphone (lues sans créer la base) : chemin, poids, version du site, type
const gardes = page => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some(b => b.name === 'tee-fichiers')) return null;
  return new Promise((ok, ko) => {
    const q = indexedDB.open('tee-fichiers'); q.onerror = () => ko(q.error);
    q.onsuccess = () => { const db = q.result, r = db.transaction('f').objectStore('f').getAll();
      r.onsuccess = () => { db.close(); ok(r.result.map(l => ({ c: l.c, o: l.d.byteLength, v: l.v, t: l.t })).sort((a, b) => a.c < b.c ? -1 : 1)); };
      r.onerror = () => ko(r.error); };
  });
});
const carteLidar = page => page.evaluate(() => document.documentElement.classList.contains('carteL'));
const poids = p => fs.statSync(path.join(DEPOT, p)).size;
// attend que tous les fichiers du parcours soient gardés, avec la version voulue
const attendreGardes = (page, id, version) => expect.poll(async () => ((await gardes(page)) || []).filter(l => l.v === version).map(l => l.c),
  { timeout: 60_000, message: `fichiers de ${id} gardés dans le téléphone (version ${version})` }).toEqual(fichiersDe(id));
// les messages attendus quand un fichier manque dans l'app (Android répond 404) ne sont pas des erreurs de l'app
const sansErreurDApp = journal => { journal.console = journal.console.filter(t => !/status of (404|500)|chargement du parcours|carte LiDAR indisponible/.test(t)); sansErreur(journal); };

test('le banc a de quoi essayer : un parcours emporté, un parcours absent de l\'app, un parcours à moitié emporté', () => {
  expect(EMPORTES.has('data.json') && EMPORTES.has('lidar/phare/ao.png'), 'Le Phare est emporté en entier').toBe(true);
  expect(AILLEURS, 'un parcours absent de l\'app').toBeTruthy();
  expect(JAMAIS, 'un second parcours absent de l\'app').toBeTruthy();
  for (const p of fichiersDe(AILLEURS)) expect(fs.existsSync(path.join(DEPOT, p)), p).toBe(true);
});

test('accueil et parcours emporté (Le Phare) : rien n\'est demandé au site, rien n\'est gardé en plus', async ({ page, context, baseURL, journal }) => {
  const S = await appLegere(context, baseURL);
  await ouvrirAccueil(page);
  await page.waitForTimeout(1500);
  expect(S.demandes, 'l\'accueil ne télécharge aucun parcours').toEqual([]);
  await ouvrirParcours(page, 'phare');
  expect(await carteLidar(page), 'carte LiDAR du Phare, lue dans l\'app').toBe(true);
  await page.waitForTimeout(7500); // au-delà du délai de mise à jour
  expect(S.demandes, 'demandes au site').toEqual([]);
  expect(await gardes(page), 'aucune copie gardée').toBeNull();
  sansErreurDApp(journal);
});

for (const plateforme of ['ios', 'android']) {
  test(`parcours absent de l'app (${plateforme === 'ios' ? 'iPhone' : 'Android'}) : téléchargé à la première ouverture, carte comprise, gardé, puis rejoué sans réseau`, async ({ page, context, baseURL, journal }) => {
    test.setTimeout(240_000);
    const S = await appLegere(context, baseURL, plateforme);
    // 1. première ouverture, avec du réseau
    await ouvrirParcours(page, AILLEURS);
    expect(await carteLidar(page), 'carte LiDAR téléchargée et affichée').toBe(true);
    expect([...new Set(S.demandes)].sort(), 'demandés au site : la version, puis les fichiers du parcours, une fois chacun').toEqual(['/beta/sw.js', ...fichiersDe(AILLEURS)].sort());
    expect(S.demandes.length, 'aucun fichier demandé deux fois').toBe(fichiersDe(AILLEURS).length + 1);
    await attendreGardes(page, AILLEURS, VERSION);
    for (const l of await gardes(page)) expect(l.o, `copie entière de ${l.c}`).toBe(poids(l.c));
    // 2. sans réseau : le parcours s'ouvre depuis le téléphone, carte comprise, et on joue
    S.reseau = false; S.demandes.length = 0;
    await ouvrirParcours(page, AILLEURS);
    expect(await carteLidar(page), 'carte LiDAR relue dans le téléphone').toBe(true);
    expect(S.demandes.filter(p => !p.endsWith('/sw.js')), 'aucun fichier redemandé au site').toEqual([]);
    await demarrerPartie(page);
    await gps(page, versLatLon(AILLEURS, marche(AILLEURS, 1, 5)[2]));
    expect(await distanceAffichee(page), 'distance au drapeau affichée sans réseau').toBeGreaterThan(20);
    sansErreurDApp(journal);
  });
}

test('parcours jamais ouvert, sans réseau : « Pas de réseau » ; le réseau revient, « Réessayer » le télécharge', async ({ page, context, baseURL, journal }) => {
  const S = await appLegere(context, baseURL);
  S.reseau = false;
  await page.goto(`/beta/?golf=${JAMAIS}`);
  await expect(page.locator('#load')).toHaveAttribute('aria-label', 'Pas de réseau', { timeout: 30_000 });
  await expect(page.locator('#lRetry')).toBeVisible();
  await expect(page.locator('#lHome')).toBeVisible();
  expect((await gardes(page)) || [], 'rien n\'est gardé d\'un téléchargement raté').toEqual([]);
  S.reseau = true;
  await page.locator('#lRetry').click();
  await page.waitForFunction(() => document.body?.classList.contains('menu'), null, { timeout: 60_000 });
  await expect(page.locator('#load')).toHaveCount(0, { timeout: 15_000 });
  expect(await carteLidar(page)).toBe(true);
  await attendreGardes(page, JAMAIS, VERSION);
  sansErreurDApp(journal);
});

test('le site a changé : les copies gardées sont reprises en arrière-plan, et servent à l\'ouverture suivante ; sinon rien n\'est retéléchargé', async ({ page, context, baseURL, journal }) => {
  test.setTimeout(300_000);
  const S = await appLegere(context, baseURL);
  await ouvrirParcours(page, AILLEURS);
  await attendreGardes(page, AILLEURS, VERSION);
  // 1. même version du site : seule la question « quelle version ? » part
  S.demandes.length = 0;
  await ouvrirParcours(page, AILLEURS);
  await page.waitForTimeout(8500);
  expect(S.demandes, 'même version : aucun fichier retéléchargé').toEqual(['/beta/sw.js']);
  // 2. le site annonce une nouvelle version et les données du parcours ont changé : tout le parcours est repris, un fichier après l'autre
  const donnees = `/${C[AILLEURS].file}`;
  S.version = 'tee-line-beta-v999';
  S.remplace[donnees] = fs.readFileSync(path.join(DEPOT, donnees), 'utf8').replace('{', '{"essai":"nouveau",');
  S.demandes.length = 0;
  await ouvrirParcours(page, AILLEURS);
  expect(await carteLidar(page), 'pendant la mise à jour, le parcours s\'ouvre avec la copie d\'avant').toBe(true);
  await attendreGardes(page, AILLEURS, 'tee-line-beta-v999');
  expect(S.demandes.slice().sort(), 'la version, puis chaque fichier une seule fois').toEqual(['/beta/sw.js', ...fichiersDe(AILLEURS)].sort());
  // 3. ouverture suivante, sans réseau : c'est la nouvelle copie qui est lue
  S.reseau = false;
  await ouvrirParcours(page, AILLEURS);
  const lu = await page.evaluate(async t => (await (await import('./fichiers.js')).lire('..' + t)).text(), donnees);
  expect(lu.slice(0, 40), 'les données relues dans le téléphone sont les nouvelles').toContain('"essai":"nouveau"');
  expect(await carteLidar(page)).toBe(true);
  sansErreurDApp(journal);
});

test('un fichier de la carte manque sur le site : le parcours s\'ouvre quand même avec l\'ancienne carte ; dès qu\'il revient, la carte LiDAR s\'affiche', async ({ page, context, baseURL, journal }) => {
  test.setTimeout(240_000);
  const S = await appLegere(context, baseURL);
  const manque = `/lidar/${AILLEURS}/contours.json`;
  S.remplace[manque] = 500;
  await ouvrirParcours(page, AILLEURS);
  expect(await carteLidar(page), 'carte LiDAR incomplète : on garde la carte d\'avant').toBe(false);
  await expect.poll(async () => ((await gardes(page)) || []).length, { timeout: 30_000 }).toBe(fichiersDe(AILLEURS).length - 1);
  expect((await gardes(page)).map(l => l.c), 'le fichier en erreur n\'est pas gardé').not.toContain(manque);
  // le fichier revient : seul celui-là est demandé, les autres viennent du téléphone
  delete S.remplace[manque]; S.demandes.length = 0;
  await ouvrirParcours(page, AILLEURS);
  expect(await carteLidar(page), 'carte LiDAR complète').toBe(true);
  expect(S.demandes.filter(p => !p.endsWith('/sw.js')), 'seul le fichier manquant est téléchargé').toEqual([manque]);
  sansErreurDApp(journal);
});

test('parcours à moitié emporté (données dans l\'app, carte LiDAR à télécharger) : il s\'ouvre sans réseau avec l\'ancienne carte, puis avec la carte LiDAR dès qu\'il y a du réseau', async ({ page, context, baseURL, journal }) => {
  test.skip(!A_MOITIE, 'aucun parcours à moitié emporté dans cette copie de l\'app');
  test.setTimeout(240_000);
  const S = await appLegere(context, baseURL);
  S.reseau = false;
  await ouvrirParcours(page, A_MOITIE);
  expect(await carteLidar(page), 'sans réseau à la première ouverture : ancienne carte').toBe(false);
  await demarrerPartie(page);
  S.reseau = true; S.demandes.length = 0;
  await ouvrirParcours(page, A_MOITIE);
  expect(await carteLidar(page), 'avec du réseau : carte LiDAR téléchargée').toBe(true);
  const carte = fichiersDe(A_MOITIE).filter(p => p.startsWith('/lidar/'));
  expect(S.demandes.filter(p => !p.endsWith('/sw.js')).sort(), 'seule la carte est téléchargée : les données sont dans l\'app').toEqual(carte);
  await expect.poll(async () => ((await gardes(page)) || []).map(l => l.c), { timeout: 30_000 }).toEqual(carte);
  sansErreurDApp(journal);
});

test('site web (pas l\'app) : rien ne change, aucun fichier n\'est demandé à une autre adresse ni gardé à part', async ({ page, context, journal }) => {
  const versLeSite = [];
  await context.route(`${SITE}/**`, r => { versLeSite.push(r.request().url()); return r.abort(); });
  await ouvrirParcours(page, AILLEURS);
  expect(await carteLidar(page)).toBe(true);
  await page.waitForTimeout(7500);
  expect(versLeSite, 'demandes vers https://teeline.eu depuis le site lui-même').toEqual([]);
  expect(await gardes(page), 'pas de base « tee-fichiers » sur le site web').toBeNull();
  const lus = [...new Set(journal.requetes.map(u => new URL(u)).filter(u => duParcours(u.pathname.slice(1))).map(u => u.pathname))].sort();
  expect(lus, 'les fichiers du parcours sont lus à la même adresse que la page, comme avant').toEqual(fichiersDe(AILLEURS));
  sansErreur(journal);
});

// Le téléphone verrouillé (ou une autre app devant) entre deux coups : le GPS s'arrête, le joueur marche, puis il rouvre et glisse tout de suite.
// Tant qu'un nouveau point n'est pas arrivé, l'app ne connaît que l'ancienne place : la balle ne doit pas s'y marquer (lot 160).
import { test, expect, sansErreur, rapide, ouvrirParcours, demarrerPartie, versLatLon, marche, glisser, etatPartie } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'phare', P = marche(ID, 1, 9);
// le GPS de l'essai : il n'envoie un point que quand on le demande, avec l'âge que l'on veut (comme celui d'un iPhone, qui commence par le dernier point connu)
const tenirLeGps = page => page.addInitScript(() => {
  const S = new Set(); let k = 0; window.__point = (lat, lon, age = 0, acc = 4) => { for (const s of S) s.ok({ coords: { latitude: lat, longitude: lon, accuracy: acc }, timestamp: Date.now() - age }); };
  window.__refus = () => { for (const s of S) s.ko({ code: 1 }); };
  const G = { watchPosition: (ok, ko) => { S.add({ id: ++k, ok, ko }); return k; }, clearWatch: id => { for (const s of S) if (s.id === id) S.delete(s); }, getCurrentPosition: (ok, ko, o) => { setTimeout(() => ko({ code: 3 }), Math.min(o?.timeout || 1e4, 3000)); } };
  Object.defineProperty(navigator, 'geolocation', { configurable: true, get: () => G });
  let cache = false; Object.defineProperty(document, 'hidden', { configurable: true, get: () => cache }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => cache ? 'hidden' : 'visible' });
  window.__cacher = v => { cache = v; document.dispatchEvent(new Event('visibilitychange')); };
});
const point = (page, p, age, acc) => { const l = versLatLon(ID, p); return page.evaluate(([a, b, c, d]) => window.__point(a, b, c, d), [l.latitude, l.longitude, age, acc]); };
const balles = async page => ((await etatPartie(page, ID))?.shots?.[1] || []).map(b => [b[0], b[1]]);
const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pale = page => page.locator('#remV').evaluate(e => e.classList.contains('perdu'));
// une balle marquée en P[3], quelques pas jusqu'en P[4], puis le téléphone verrouillé `ms` ; au retour, le joueur est en P[7]
async function verrouille(page, ms) {
  await page.clock.install(); await tenirLeGps(page);
  await ouvrirParcours(page, ID); await point(page, P[0]); await demarrerPartie(page);
  await point(page, P[3]); await page.waitForTimeout(300); await glisser(page, 260);
  await expect.poll(() => balles(page).then(b => b.length)).toBe(1);
  await point(page, P[4]); await page.waitForTimeout(300); expect(await pale(page)).toBe(false);
  await cacheEtRouvre(page, ms);
}
// à partir de là, l'heure n'avance que quand l'essai le dit (runFor, fastForward) : une machine lente ne change rien au résultat
async function cacheEtRouvre(page, ms) {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 2000));
  await page.evaluate(() => __cacher(true)); await page.clock.fastForward(ms); await page.evaluate(() => __cacher(false)); await page.clock.runFor(200);
}

test('rouvert après trois minutes de marche : le coup glissé tout de suite attend le GPS, puis se marque à la vraie place', async ({ page, journal }) => {
  await verrouille(page, 180_000);
  expect(await pale(page), 'la distance d\'avant la marche pâlit').toBe(true);
  await expect(page.locator('#remS')).not.toHaveText('GPS perdu'); // pas d'alarme : le GPS se remet en route
  await glisser(page, 260); await page.clock.runFor(500);
  await expect(page.locator('#remG')).toBeVisible(); await expect(page.locator('#remG')).toHaveText('attente du GPS');
  await point(page, P[4], 175_000); await page.clock.runFor(300); // iOS redonne d'abord le dernier point connu, d'avant la marche
  await point(page, P[5], 0, 65); await page.clock.runFor(300); // puis un point très large
  expect(await balles(page), 'rien ne se marque avant un vrai point').toHaveLength(1);
  await point(page, P[7]); await page.clock.runFor(300);
  await expect(page.locator('#gBot')).toHaveClass(/note/); await expect(page.locator('#remDit')).toHaveText('2e coup noté');
  const fin = await balles(page); expect(fin).toHaveLength(2); expect(ecart(fin[1], P[7]), 'balle marquée là où il est (m)').toBeLessThan(1);
  expect(await pale(page)).toBe(false); await expect(page.locator('#remG')).toBeHidden(); await expect(page.locator('#toast')).toBeHidden();
  sansErreur(journal);
});

test('rouvert sans GPS : au bout de huit secondes le coup est compté quand même, et l\'app dit où', async ({ page, journal }) => {
  await verrouille(page, 180_000); await glisser(page, 260); await page.clock.runFor(400);
  expect(await balles(page)).toHaveLength(1);
  await page.clock.fastForward(8_000); await page.clock.runFor(300);
  await expect.poll(() => balles(page).then(b => b.length)).toBe(2);
  await expect(page.locator('#toastT')).toContainText('GPS perdu : le coup est noté à ta dernière position');
  expect(ecart((await balles(page))[1], P[4])).toBeLessThan(1); expect(await pale(page)).toBe(true);
  await point(page, P[7]); await page.clock.runFor(300); expect(await pale(page)).toBe(false); expect(await balles(page), 'compté une seule fois').toHaveLength(2);
  sansErreur(journal);
});

test('le coup qui attend le GPS s\'oublie en ramenant le bouton ; le coup d\'avant reste', async ({ page, journal }) => {
  const x = () => page.evaluate(() => document.getElementById('ball').style.getPropertyValue('--x'));
  await verrouille(page, 180_000); await glisser(page, 260); await page.clock.runFor(500); await expect(page.locator('#remG')).toHaveText('attente du GPS');
  await glisser(page, -100); await page.clock.runFor(500); expect(await x(), 'ramené à moitié : il repart au bout, et attend toujours').not.toBe('0px'); await expect(page.locator('#remG')).toBeVisible();
  await glisser(page, -280); await page.clock.runFor(500); expect(await x()).toBe('0px'); await expect(page.locator('#remG')).toBeHidden();
  await point(page, P[7]); await page.clock.runFor(9_000); expect(await balles(page), 'le GPS répond : rien ne se marque, et le coup d\'avant est toujours là').toHaveLength(1);
  await glisser(page, 260); await page.clock.runFor(500); expect(await balles(page), 'la piste marque de nouveau').toHaveLength(2);
  sansErreur(journal);
});

test('reverrouillé pendant l\'attente : le coup est compté une seule fois', async ({ page, journal }) => {
  await verrouille(page, 180_000); await glisser(page, 260); await page.clock.runFor(400);
  await page.evaluate(() => __cacher(true)); expect(await balles(page), 'compté avant que l\'iPhone endorme l\'app').toHaveLength(2);
  await page.clock.fastForward(60_000); await page.evaluate(() => __cacher(false)); await point(page, P[8]); await page.clock.runFor(1_500);
  expect(await balles(page)).toHaveLength(2); await glisser(page, 260); await page.clock.runFor(300); await expect.poll(() => balles(page).then(b => b.length), 'le coup d\'après se marque tout de suite').toBe(3);
  sansErreur(journal);
});

test('absence de quelques secondes : rien n\'attend, le coup se marque tout de suite', async ({ page, journal }) => {
  await verrouille(page, 1_000); expect(await pale(page)).toBe(false); // deux secondes de plus dans verrouille
  await glisser(page, 260); await page.clock.runFor(100); await expect.poll(() => balles(page).then(b => b.length)).toBe(2);
  sansErreur(journal);
});

test('au retour, une pénalité ne part pas de l\'ancienne place', async ({ page, journal }) => {
  await verrouille(page, 180_000);
  await page.evaluate(() => { document.getElementById('pen').click(); document.getElementById('penHZ').click(); });
  await expect(page.locator('#toastT')).toContainText('Position GPS pas encore trouvée'); expect(await balles(page)).toHaveLength(1);
  await point(page, P[7]); await page.clock.runFor(300);
  await page.evaluate(() => { document.getElementById('pen').click(); document.getElementById('penHZ').click(); });
  const b = await balles(page); expect(b).toHaveLength(3); expect(ecart(b[1], P[7])).toBeLessThan(1);
  sansErreur(journal);
});

test('rouvert près du drapeau : le coup se marque sur le green, et le bouton passe au milieu', async ({ page, journal }) => {
  await verrouille(page, 180_000); await expect(page.locator('#gBot')).not.toHaveClass(/pres/);
  await glisser(page, 260); await page.clock.runFor(300); await point(page, P[8]); await page.clock.runFor(300);
  await expect(page.locator('#remDit')).toHaveText('2e coup noté'); await expect(page.locator('#gBot')).toHaveClass(/note/); await expect(page.locator('#remG')).toBeHidden();
  await expect(page.locator('#gBot')).toHaveClass(/pres/); const b = await balles(page); expect(b).toHaveLength(2); expect(ecart(b[1], P[8])).toBeLessThan(1);
  sansErreur(journal);
});

for (const [cas, venir, mot] of [['hors du golf', page => page.evaluate(() => window.__point(48.85, 2.35)), 'hors du golf'], ['GPS refusé entre-temps', page => page.evaluate(() => window.__refus()), 'GPS refusé']])
  test(`le coup attendait, et la réponse est « ${cas} » : le bouton revient, rien n'est noté ailleurs`, async ({ page, journal }) => {
    await verrouille(page, 180_000); await glisser(page, 260); await page.clock.runFor(300); await venir(page); await page.clock.runFor(9_000);
    await expect(page.locator('#remS')).toBeVisible(); await expect(page.locator('#remS')).toContainText(mot); await expect(page.locator('#remG')).toBeHidden();
    expect(await balles(page)).toHaveLength(1); expect(await pale(page)).toBe(false);
    expect(await page.evaluate(() => document.getElementById('ball').style.getPropertyValue('--x'))).toBe('0px');
    sansErreur(journal);
  });

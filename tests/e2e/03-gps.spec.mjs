// GPS simulé : un joueur virtuel marche le long de chaque trou.
// On compare la distance affichée « AU DRAPEAU » à un calcul indépendant (géodésique WGS84, bibliothèque de C. Karney).
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, sansErreur, BANC, ouvrirParcours, demarrerPartie, GOLFS, donnees, drapeau, versLatLon, distanceVraie, marche, gps,
  distanceAffichee, etatPartie, menuPartie, rapide, espionGps, couperServices, coup } from '../outils/aide.mjs';

test.use(rapide);

async function allerAuTrou(page, n) {
  await menuPartie(page, 'carte');
  await expect(page.locator('#sheet')).toBeVisible();
  await page.locator('#score .h', { hasText: new RegExp(`^${n}$`) }).first().click();
  await expect(page.locator('#gTagT')).toHaveText(new RegExp(`Trou ${n}$`, 'i'));
  await expect(page.locator('#sheet')).toBeHidden();
}

// Rapport P-04 : sur ces parcours, au moins un trou est assez long pour que l'écart dépasse 1 m.
const P04 = new Set(['phare', 'ilbarritz', 'chiberta']);

// Ce que le joueur VOIT : un texte affiché à l'écran (pas seulement présent dans la page)
const texteVisible = (page, re) => page.getByText(re).filter({ visible: true }).first();

for (const [id, g] of Object.entries(GOLFS)) {
  test(`${g.nom} : distance au drapeau à 1 m près sur chacun des ${g.trous} trous`, async ({ page, journal }, info) => {
    const D = donnees(id);
    await ouvrirParcours(page, id);
    await demarrerPartie(page, { trou: 1 });
    const mesures = [];
    for (const h of D.holes) {
      if (h.n > 1) await allerAuTrou(page, h.n);
      const pin = versLatLon(id, drapeau(id, h.n));
      let avant = null;
      for (const p of marche(id, h.n, 5)) {
        const ll = versLatLon(id, p);
        const vrai = distanceVraie(ll, pin);
        await gps(page, ll);
        if (avant !== null && Math.round(vrai) !== avant) await expect.poll(() => distanceAffichee(page), { timeout: 5000 }).not.toBe(avant);
        const affiche = await distanceAffichee(page);
        avant = affiche;
        mesures.push({ trou: h.n, vrai: +vrai.toFixed(2), affiche, ecart: +(affiche - vrai).toFixed(2) });
      }
    }
    await info.attach(`distances-${id}.json`, { body: JSON.stringify(mesures, null, 1), contentType: 'application/json' });
    fs.mkdirSync(path.join(BANC, 'docs', 'tests', 'mesures'), { recursive: true });
    fs.writeFileSync(path.join(BANC, 'docs', 'tests', 'mesures', `distances-${id}.json`), JSON.stringify(mesures, null, 1));
    const pire = mesures.reduce((a, m) => Math.abs(m.ecart) > Math.abs(a.ecart) ? m : a);
    console.log(`${g.nom} : ${mesures.length} mesures, pire écart ${pire.ecart} m (trou ${pire.trou}, ${pire.vrai} m)`);
    sansErreur(journal);
    expect(mesures.length, 'tous les trous ont été parcourus').toBe(g.trous * 5);
    // Rapport P-04 : l'app compte 110 574 m par degré de latitude (la valeur de l'équateur) au lieu d'environ 111 100 m ici :
    // les distances sont trop courtes de 0,16 à 0,48 %, jusqu'à 1,8 m. Retirer la ligne suivante une fois corrigé.
    test.fail(P04.has(id), 'Rapport P-04 : écart > 1 m sur les longues distances (constantes de projection)');
    for (const m of mesures) expect(Math.abs(m.ecart), `trou ${m.trou} à ${m.vrai} m : affiché ${m.affiche} m`).toBeLessThanOrEqual(1);
  });
}

test('un coup est enregistré à l\'endroit donné par le GPS, et le premier coup trop près du départ est signalé', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page, { trou: 1 });
  const [depart, , milieu] = marche('phare', 1, 5);
  const notes = async () => (await etatPartie(page, 'phare'))?.shots?.[1]?.length ?? 0;
  await gps(page, versLatLon('phare', depart));
  await coup(page); // appui long sur le panneau, encore au départ : l'app prévient au lieu de noter
  await expect(page.locator('#toast')).toContainText(/encore au départ/);
  expect(await notes(), 'rien de noté au départ').toBe(0);
  await gps(page, versLatLon('phare', milieu));
  await coup(page);
  await expect(page.locator('#remN')).toHaveText('1er coup noté');
  await expect.poll(notes).toBe(1);
  const balle = (await etatPartie(page, 'phare')).shots[1][0];
  expect(Math.hypot(balle[0] - milieu[0], balle[1] - milieu[1]), 'position du coup (m)').toBeLessThan(0.5);
  sansErreur(journal);
});

// Depuis le 20 décembre (bêta v61), « Mon compte › Distances » bascule entre mètres et yards. Les données restent en mètres.
test('réglage « Distances : yards » : la distance au drapeau est convertie (1 yard = 0,9144 m), puis revient en mètres', async ({ page, journal }) => {
  // le réglage est gardé dans le téléphone (tee.unite) : on le pose avant d'ouvrir l'app, comme s'il avait été choisi la veille
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('pose')) { localStorage.setItem('tee.unite', 'yd'); sessionStorage.setItem('pose', '1'); } } catch (e) {} });
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page, { trou: 1 });
  const ici = versLatLon('phare', marche('phare', 1, 5)[2]);
  const vrai = distanceVraie(ici, versLatLon('phare', drapeau('phare', 1)));
  await gps(page, ici);
  const el = page.locator('#remV');
  const yards = async () => +((await el.getAttribute('aria-label')) || '').match(/(\d+) yards/)?.[1];
  await expect.poll(async () => Math.abs(await yards() - vrai / 0.9144), { message: `${Math.round(vrai / 0.9144)} yards attendus`, timeout: 8000 }).toBeLessThanOrEqual(2);
  const yd = await yards();
  await expect(el).toContainText('yd');
  // retour en mètres, par la même fonction que la ligne « Distances » de Mon compte : l'écran change tout de suite
  await page.evaluate(() => window.TeeU.set('m'));
  await expect(el).toHaveAttribute('aria-label', /\d+ mètres/);
  const m = await distanceAffichee(page);
  expect(Math.abs(m - vrai), `${m} m affichés, ${vrai.toFixed(1)} m en vrai`).toBeLessThanOrEqual(2);
  expect(Math.abs(yd - m / 0.9144), 'yards et mètres d\'accord entre eux').toBeLessThanOrEqual(1);
  await expect(el).not.toContainText('yd');
  sansErreur(journal);
});

test('GPS imprécis : la précision s\'affiche et la couleur passe au rouge', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const p = versLatLon('phare', marche('phare', 1, 5)[2]);
  await gps(page, p, 4);
  await expect(page.locator('#gTagG')).toHaveClass(/\bok\b/);
  await page.waitForTimeout(10_500); // passé 10 s, un point moins précis n'est plus pris pour un « réveil » du téléphone
  await gps(page, { latitude: p.latitude + 1e-5, longitude: p.longitude }, 60);
  await expect(page.locator('#gTagG')).toHaveClass(/\bbad\b/);
  await expect(page.locator('#gTagG')).toContainText('±60 m');
  sansErreur(journal);
});

// Rapport P-05, corrigé le 20 décembre (bêta v58) : la raison s'écrit sous la distance, dans le panneau sombre.
// Le détail (mise en avant, carré vermillon, lien « réglages » de l'app iPhone) est vérifié dans 10-corrections.spec.mjs.
test('position approximative (« Position exacte » coupée sur l\'iPhone) : le joueur le voit', async ({ page, journal }) => {
  await page.context().setGeolocation({ latitude: 43.4918, longitude: -1.545, accuracy: 3000 });
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await expect(page.locator('#gTagG')).toHaveClass(/\boff\b/); // rond vide : pas de GPS utilisable
  await expect(texteVisible(page, /position approximative/i)).toBeVisible({ timeout: 3000 });
  sansErreur(journal);
});

test('joueur loin de tout parcours : pas de distance calculée depuis sa vraie position, et un message visible', async ({ page, journal }) => {
  await page.context().setGeolocation({ latitude: 48.8566, longitude: 2.3522, accuracy: 5 }); // Paris
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await expect(page.locator('#gTagG')).toHaveClass(/\boff\b/);
  expect(await distanceAffichee(page), 'distance depuis une balle posée au départ, pas depuis Paris').toBeLessThan(1000);
  await expect(texteVisible(page, /hors du golf · \d+ km/i)).toBeVisible({ timeout: 3000 });
  sansErreur(journal);
});

test('signal GPS perdu en pleine partie : la dernière position est gardée', async ({ page, journal }) => {
  await espionGps(page);
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 5)[2]));
  await expect(page.locator('#gTagG')).toHaveClass(/\bok\b/);
  const d = await distanceAffichee(page);
  const n = await page.evaluate(() => { // le téléphone signale « position indisponible » à l'app, comme sous les arbres
    const err = { code: 2, message: 'perdu', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
    (window.__teeErreurGps || []).forEach(f => f(err)); return (window.__teeErreurGps || []).length;
  });
  expect(n, 'l\'app suit la position avec watchPosition').toBeGreaterThan(0);
  await expect(page.locator('#gTagG')).toHaveClass(/\boff\b/); // le rond se vide : seul signe visible
  await expect(page.locator('#remV')).toHaveAttribute('aria-label', `${d} mètres`);
  sansErreur(journal);
});

test('localisation refusée : la partie reste jouable, et le joueur sait pourquoi', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], reducedMotion: 'reduce', serviceWorkers: 'block' });
  await couperServices(ctx);
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  try {
    await ouvrirParcours(page, 'phare');
    await demarrerPartie(page);
    await expect(page.locator('#gTagG')).toHaveClass(/\boff\b/);
    await expect(texteVisible(page, /position refusée/i)).toBeVisible({ timeout: 3000 });
    expect(erreurs).toEqual([]);
  } finally { await ctx.close(); }
});

test('saut de GPS hors du golf en pleine partie : un toucher sur la carte ne doit pas déplacer la balle', async ({ page }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const vrai = marche('phare', 1, 5)[2];
  await gps(page, versLatLon('phare', vrai));
  const d0 = await distanceAffichee(page);
  await gps(page, { latitude: 43.52, longitude: -1.50 }); // point aberrant à 4 km (réseau mobile)
  const vue = page.locator('#view canvas').first();
  const b = await vue.boundingBox();
  await expect(page.locator('#gpsPill')).toContainText(/km du golf/);
  test.fail(true, 'Rapport P-06 : un point GPS hors du golf remet l\'app en mode démo ; un toucher place alors la balle.');
  await vue.click({ position: { x: b.width / 2, y: b.height * 0.3 } });
  await page.waitForTimeout(400);
  await expect(page.locator('#remV')).toHaveAttribute('aria-label', `${d0} mètres`, { timeout: 3000 });
});

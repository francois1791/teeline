// Ce qu'on choisit reste choisi, et change vraiment l'app : le sac et le club d'un coup, les favoris, la langue, le style de la carte.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, coup, etatPartie, menuPartie, reprendre, rapide, CHEMIN } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom });

// touche la carte, sur la ligne du trou, jusqu'à ouvrir la fiche du coup voulu
async function ouvrirCoup(page, titre) {
  for (let y = 110; y < 620; y += 15) for (const x of [196, 176, 216]) {
    await page.mouse.click(x, y);
    if (!await page.locator('#shotBar').isVisible()) continue;
    if (titre.test(await page.locator('#shotT').textContent())) return;
    await page.locator('#shotX').click();
  }
  throw new Error(`« ${titre} » introuvable sur la carte`);
}

test('mon sac et le club d\'un coup : seuls mes clubs sont proposés, le club choisi arrive dans la base', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { user } = await faux.compte('sac@test.invalid', { pseudo: 'Sac' });
  await faux.brancher(page);
  await connecter(page, user);
  await page.goto(CHEMIN);
  await page.locator('#pick .acctBtn').first().click();
  await page.locator('#accMoi').click();
  await page.locator('#accSac').click();
  const club = k => page.locator(`#accBody [data-k="${k}"]`), avant = await page.locator('#accBody [data-k][aria-checked="true"]').count();
  for (const k of ['B7', 'H3', 'F4']) { await club(k).click(); await expect(club(k)).toHaveAttribute('aria-checked', 'false'); }
  await expect(page.locator('#accSacN')).toContainText(String(avant - 3));
  await page.addInitScript(() => { const g = navigator.geolocation, w = g.watchPosition.bind(g), c = g.getCurrentPosition.bind(g); window.__pts = []; const n = (k, f) => p => { window.__pts.push(k + ' ' + p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5) + ' ' + p.coords.accuracy); f(p); }; g.watchPosition = (a, b, o) => w(n('W', a), b, o); g.getCurrentPosition = (a, b, o) => c(n('C', a), b, o); });
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 7)[2]));
  const dis = async n => console.log('§ ' + n, await page.evaluate(() => JSON.stringify(window.__pts)), await page.evaluate(() => JSON.stringify({ pts: window.__pts, g: document.querySelector('#gTagG').className, v: document.querySelector('#remV').getAttribute('aria-label'), s: document.querySelector('#remS').textContent, n: document.querySelector('#remN').textContent, t: document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').textContent, held: document.getElementById('ball')._held, cl: document.querySelector('#gBot').className, b: document.body.className })));
  await dis('avant'); for (const k of [1,2,3]) { const l = versLatLon('phare', marche('phare', 1, 7)[2]); await gps(page, { ...l, latitude: l.latitude + k * 3e-6 }); await page.waitForTimeout(1200); await dis('point ' + k); } await coup(page); await dis('apres'); await page.waitForTimeout(3000); await dis('apres 3 s'); await coup(page); await dis('2e');
  expect((await etatPartie(page, 'phare')).shots[1], 'le coup est noté').toHaveLength(1);
  await ouvrirCoup(page, /^Coup 1/);
  await expect(page.locator('#shotClubs')).toBeVisible();
  const vus = await page.locator('#shotClubs [data-k]').evaluateAll(l => l.map(b => b.dataset.k));
  expect(vus, 'un club par case, sans ceux qu\'on a retirés').toHaveLength(avant - 3);
  for (const k of ['B7', 'H3', 'F4']) expect(vus).not.toContain(k);
  await page.locator('#shotClubs [data-k="F7"]').click();
  await page.locator('#shotClubs [data-k="DR"]').click(); // on change d'avis
  await expect(page.locator('#shotClubs [data-k="DR"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#shotClubs [aria-checked="true"]')).toHaveCount(1);
  expect((await etatPartie(page, 'phare')).shots[1][0][3]).toBe('DR');
  await expect.poll(async () => (await faux.sql('select club from public.coups'))[0]?.club, { timeout: 15000, message: 'club dans la base' }).toBe('DR');
  await page.locator('#shotClubs [data-k="DR"]').click(); // le retoucher l'enlève
  await expect(page.locator('#shotClubs [aria-checked="true"]')).toHaveCount(0);
  await expect.poll(async () => (await faux.sql('select club from public.coups'))[0]?.club, { timeout: 15000, message: 'club enlevé de la base' }).toBeNull();
  sansErreur(journal);
});

test('sans compte : la fiche d\'un coup ne propose pas de club', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 7)[2]));
  await coup(page);
  await ouvrirCoup(page, /^Coup 1/);
  await expect(page.locator('#shotClubs')).toBeHidden();
  sansErreur(journal);
});

test('favoris : on glisse une ligne, l\'étoile la range en tête de liste ; elle y reste, et on peut l\'enlever', async ({ page, journal }) => {
  await page.goto(CHEMIN);
  await mot(page, 'Les parcours').click();
  const ligne = page.locator('#pickAll .hRow[data-g]').filter({ visible: true }).first();
  await expect(ligne).toBeVisible();
  const id = await ligne.getAttribute('data-g');
  const glisser = async l => { const b = await l.boundingBox(); await page.mouse.move(b.x + 200, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + 120, b.y + b.height / 2, { steps: 8 }); await page.mouse.up(); };
  const favoris = () => page.evaluate(() => JSON.parse(localStorage.getItem('tee.favoris') || '[]'));
  await glisser(ligne);
  await page.getByRole('button', { name: 'Ajouter aux favoris' }).filter({ visible: true }).first().click();
  expect(await favoris()).toEqual([id]);
  await expect(page.locator('#pickAll')).toContainText(/Favoris/i);
  await page.reload();
  await expect(page.locator('#pickAll')).toContainText(/Favoris/i);
  await glisser(page.locator(`#pickAll .hRow[data-g="${id}"]`).filter({ visible: true }).first());
  await page.getByRole('button', { name: 'Retirer des favoris' }).filter({ visible: true }).first().click();
  expect(await favoris()).toEqual([]);
  await expect(page.locator('#pickAll')).not.toContainText(/Favoris/i);
  sansErreur(journal);
});

test('langue : l\'anglais se choisit dans les Réglages, reste après une réouverture, et la partie en cours est gardée', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 7)[2]));
  await coup(page);
  const avant = (await etatPartie(page, 'phare')).shots;
  await page.goto(CHEMIN);
  await page.locator('#pick .acctBtn').first().click();
  await page.locator('#accAff').click();
  await page.locator('#acc [data-q="lg"][data-v="en"]').click();
  await expect(page.locator('#acc [data-q="lg"][data-v="en"]'), 'les réglages se rouvrent, en anglais').toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#acc')).toContainText('Distances');
  await page.locator('#accX').click();
  await expect(page.locator('#pickList')).toContainText(/Courses/i);
  await page.goto(`${CHEMIN}?golf=phare`);
  await reprendre(page);
  await expect(page.locator('#gTagT')).toHaveText(/Hole 1$/i);
  expect((await etatPartie(page, 'phare')).shots).toEqual(avant);
  sansErreur(journal);
});

test('style de la carte : celui qu\'on touche est gardé pour les parties suivantes', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  const photo = async () => { await page.waitForTimeout(800); return page.screenshot({ clip: { x: 20, y: 100, width: 350, height: 260 } }); };
  const avant = await photo();
  await menuPartie(page, 'style');
  const actuel = await page.locator('#stySh .styC[aria-pressed="true"]').getAttribute('data-s');
  const autre = page.locator('#stySh .styC[aria-pressed="false"]').last(), id = await autre.getAttribute('data-s');
  await autre.click();
  await expect(page.locator('#stySh')).toBeHidden();
  await expect.poll(async () => (await photo()).equals(avant), { message: 'la carte change', timeout: 20000 }).toBe(false);
  await page.goto(`${CHEMIN}?golf=phare`);
  await reprendre(page);
  await menuPartie(page, 'style');
  await expect(page.locator('#stySh .styC[aria-pressed="true"]')).toHaveAttribute('data-s', id);
  expect(id).not.toBe(actuel);
  sansErreur(journal);
});

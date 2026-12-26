// Lot 162 (26 décembre) : la suite du lot 157.
// A. Quatre demandes de francois (26 décembre, 7 h 32 et 7 h 47), essais en fin de fichier :
//  - le titre d'une page ouverte ne se touche plus, seul le rond ramène en arrière ; il se distingue des boutons par son dessin (son choix : « contour à l'encre ») ;
//  - Réglages : les mots sont des boutons entiers, de la taille du titre (« dans réglages tout pèse pareil ») ; le bouton touché monte sans changer de taille ;
//  - Découvrir : les trois catégories sont rapprochées ; leurs sujets ont la taille de leurs boutons (17 points, demandé par le fil de la police) ;
//  - Statistiques : les catégories sont des boutons, comme dans les autres menus (son choix : « resserrés, comme Découvrir »).
//  - suite du contour d'encre : dans les Réglages, le champ où l'on écrit est cerclé de vermillon, comme la case du code ; à l'encre, il passait pour le double du titre
//    (choix du coordinateur sur la recommandation du fil, dit à francois, qui peut revenir dessus).
//  Les cas du lot 157 que cela change sont adaptés dans 38-lot-157-bouton-en-titre.spec.mjs ; 01, 05 et 26 passent par le rond retour.
// B. Quatre retouches relevées par le contrôle design sur la version en ligne (v182) :
//  1. sur un écran plus court que 600 points (320 × 568), une page ouverte ne garde plus la hauteur de l'accueil : une page qui tient entière ne défile pas.
//     Elle ne reste donc plus descendue, son titre à moitié sous le fondu, après une recherche sans résultat ou une catégorie de Découvrir refermée ;
//  2. dans les Réglages, un mot seul sur sa ligne passe sur deux lignes au lieu de pousser sa flèche hors de la carte
//     (français à 320 points, « Demander l'ajout d'un parcours » dans « Signaler un problème ») ;
//  3. le retour du pouce sur une page descendue : le titre caché sous le fondu rentre avec les lignes, son point avec lui ; il ne laisse plus son ombre seule ;
//  4. « Demander ce parcours » est crème avec son ombre légère, comme les autres boutons de la page (gris, il ressemblait au champ de recherche).
// Rien ne sort du banc : faux Supabase (base locale), adresses en .invalid.
import { test, expect, rapide, ouvrirAccueil, sansErreur } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);

const CREME = 'rgb(247, 242, 228)', OMBRE = /^rgba\(43, 42, 38, 0\.16\) 0px 1px 8px 0px$/;
const LANGUES = [['français', 'fr-FR'], ['anglais', 'en-GB'], ['allemand', 'de-DE'], ['espagnol', 'es-ES'], ['italien', 'it-IT']];
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom, exact: true });
const allure = loc => loc.evaluate(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return { fond: c.backgroundColor, bord: c.boxShadow, h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width) }; });
const restes = page => page.evaluate(() => document.querySelectorAll('.filE,.filV,.corde').length + (document.getElementById('pick').classList.contains('busy') ? 100 : 0));
const anime = page => page.emulateMedia({ reducedMotion: 'no-preference' });
// où en est la page : de combien elle est descendue, de combien elle peut encore descendre, et si son haut porte le fondu (classe desc)
const place = (page, id = 'pick') => page.evaluate(id => { const e = document.getElementById(id); return { y: Math.round(e.scrollTop), max: e.scrollHeight - e.clientHeight, desc: e.classList.contains('desc') }; }, id);
const EN_HAUT = { y: 0, max: 0, desc: false };
// un doigt posé sur le trait, tiré vers la droite ; « lever » le relâche
async function doigt(page, y = 420, x = 24) {
  const c = await page.context().newCDPSession(page), pt = X => [{ x: X, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }]; let ici = x;
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x) });
  return {
    async tirer(dx, ms = 220) { const de = ici, n = 10; for (let i = 1; i <= n; i++) { ici = de + (x + dx - de) * i / n; await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(ici) }); await page.waitForTimeout(ms / n); } await page.waitForTimeout(140); },
    async lever() { await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); },
  };
}

test.describe('sur le petit iPhone (320 × 568)', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('Parcours : après une recherche sans résultat la page tient entière, elle ne reste pas descendue', async ({ page, journal }) => {
    await ouvrirAccueil(page);
    expect((await place(page)).max, 'l\'accueil garde ses 600 points de haut : il défile de 32').toBe(32);
    await mot(page, 'Parcours').click(); const titre = page.locator('#pickAll .hTi > span'); await expect(titre).toBeVisible(); await expect.poll(() => restes(page)).toBe(0);
    const t0 = await allure(titre);
    await page.evaluate(() => { document.getElementById('pick').scrollTop = 300; }); await expect(page.locator('#pick')).toHaveClass(/\bdesc\b/);
    await page.locator('#pickAll .hFind input').fill('zzz'); await expect(page.locator('#pickAll .hAsk')).toBeVisible();
    await expect.poll(() => place(page), 'la page tient entière : plus rien à faire défiler, elle est en haut, sans fondu').toEqual(EN_HAUT);
    expect((await allure(titre)).y, 'le titre est à sa place, entier').toBe(t0.y);
    expect((await allure(page.locator('#pick .acctBtn').first())).y, 'la roue des réglages est entière').toBeGreaterThanOrEqual(8);
    await page.locator('#pickAll .hFind input').fill(''); await expect(page.locator('#pickAll .hAsk')).toHaveCount(0);
    expect((await place(page)).max, 'la liste revenue, la page défile de nouveau').toBeGreaterThan(200);
    await page.locator('#pickAll .filF').click(); await expect(page.locator('#pickAll')).toBeHidden(); await expect.poll(() => restes(page)).toBe(0);
    expect((await place(page)).max, 'de retour à l\'accueil, qui garde sa hauteur').toBe(32);
    sansErreur(journal);
  });

  test('Découvrir : fermée, la page tient entière, « Garder Découvrir ? » comprise ; une catégorie refermée la ramène en haut', async ({ page, journal }) => {
    await ouvrirAccueil(page);
    await mot(page, 'Découvrir').click(); const titre = page.locator('#pickDec .hTi > span'); await expect(titre).toBeVisible(); await expect.poll(() => restes(page)).toBe(0);
    expect(await place(page), 'tout fermé : rien à faire défiler').toEqual(EN_HAUT);
    const garder = await allure(page.locator('#pickDec .dGar')); expect(garder.y + garder.h, '« Garder Découvrir ? » se lit en entier sans faire défiler').toBeLessThanOrEqual(568);
    const t0 = await allure(titre);
    for (const k of [0, 2]) {
      await page.locator('#pickDec .dC').nth(k).click(); await expect.poll(async () => (await place(page)).y, `catégorie ${k + 1} ouverte : la page descend`).toBeGreaterThan(40);
      await page.locator('#pickDec .dC[aria-expanded="true"]').click();
      await expect.poll(() => place(page), `catégorie ${k + 1} refermée : la page est revenue en haut, sans fondu`).toEqual(EN_HAUT);
      expect((await allure(titre)).y, 'le titre est à sa place, entier').toBe(t0.y);
    }
    sansErreur(journal);
  });

  // chaque ligne de la carte des sujets : rien ne déborde, le mot s'arrête avant sa flèche (ou son icône), qui reste dans la carte
  const carte = page => page.evaluate(() => { const c = document.getElementById('accBugS');
    return [...c.querySelectorAll('.accL')].map(e => { const r = e.getBoundingClientRect(), s = e.querySelector('span').getBoundingClientRect(), g = e.querySelector('svg'), q = g && g.getBoundingClientRect();
      return { deborde: e.scrollWidth > e.clientWidth + 1 || c.scrollWidth > c.clientWidth + 1, mot: s.left >= r.left + 15 && s.right <= (q ? q.left : r.right - 36) + 1, icone: !q || q.right <= r.right - 8, h: Math.round(r.height), lignes: Math.round(s.height / 19.4) }; }); });
  const verifier = (L, n, quoi) => { expect(L.length, `${quoi} : ${n} ligne(s)`).toBe(n);
    L.forEach((l, i) => { expect(l.deborde, `${quoi}, ligne ${i + 1} : rien ne déborde de la carte`).toBe(false); expect(l.mot, `${quoi}, ligne ${i + 1} : le mot laisse sa place à la flèche`).toBe(true);
      expect(l.icone, `${quoi}, ligne ${i + 1} : l'icône est dans la carte`).toBe(true); expect(l.h, `${quoi}, ligne ${i + 1} : la ligne garde sa hauteur`).toBe(52); expect(l.lignes).toBeLessThanOrEqual(2); }); };
  for (const [langue, code] of LANGUES) test.describe(langue, () => {
    test.use({ locale: code });
    test('« Signaler un problème » : chaque sujet tient dans sa carte, sa flèche avec lui', async ({ page, journal }) => {
      const faux = await fauxSupabase(), { user } = await faux.compte(`suite-${code}@test.invalid`, { pseudo: 'Suite' });
      await faux.brancher(page); await ouvrirAccueil(page);
      await page.locator('#pick .acctBtn').first().click(); await page.locator('#accBug').click(); await expect(page.locator('#accBugS a.accL')).toHaveCount(3);
      const invite = await carte(page); verifier(invite, 3, 'sans compte');
      if (code === 'fr-FR') expect(invite[0].lignes, '« Demander l\'ajout d\'un parcours » passe sur deux lignes').toBe(2);
      await page.locator('#accX').click(); await expect(page.locator('#acc')).toBeHidden(); // les réglages refermés : au rechargement, l'app ne les rouvre pas d'elle-même
      await connecter(page, user); await ouvrirAccueil(page);
      await page.locator('#pick .acctBtn').first().click(); await page.locator('#accBug').click(); await expect(page.locator('#accBugS button.accL')).toHaveCount(3);
      verifier(await carte(page), 3, 'membre');
      for (const k of ['parcours', 'bug', 'autre']) {
        await page.locator(`#accBugS button[data-sj="${k}"]`).click(); await expect(page.locator('#accBugT')).toBeVisible();
        verifier(await carte(page), 1, `sujet choisi « ${k} »`);
        await page.locator('#accBugS button[data-sj=""]').click(); await expect(page.locator('#accBugS button.accL')).toHaveCount(3);
      }
      expect(await page.evaluate(() => { const a = document.getElementById('acc'); return a.scrollWidth - a.clientWidth; }), 'la page ne déborde pas en largeur').toBe(0);
      sansErreur(journal);
    });
  });
});

test('sur un grand iPhone rien ne change : la page ouverte a la hauteur de l\'écran, les sujets de « Signaler un problème » tiennent sur une ligne', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  expect((await place(page)).max, 'l\'accueil ne défile pas').toBe(0);
  await mot(page, 'Parcours').click(); await expect(page.locator('#pickAll .hTi > span')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('#pick .hIn').offsetHeight - document.getElementById('pick').clientHeight), 'la colonne de la page a la hauteur de l\'écran').toBe(0);
  await page.locator('#pickAll .filF').click(); await expect(page.locator('#pickAll')).toBeHidden();
  await page.locator('#pick .acctBtn').first().click(); await page.locator('#accBug').click(); await expect(page.locator('#accBugS a.accL')).toHaveCount(3);
  const L = await page.evaluate(() => [...document.querySelectorAll('#accBugS .accL')].map(e => ({ h: Math.round(e.getBoundingClientRect().height), mot: Math.round(e.querySelector('span').getBoundingClientRect().height) })));
  for (const l of L) { expect(l.h).toBe(52); expect(l.mot, 'une seule ligne').toBeLessThan(26); }
  sansErreur(journal);
});

test.describe('le retour du pouce sur une page descendue', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'les doigts simulés n\'existent que dans Chromium');
  test('le titre que le fondu cache rentre avec les lignes, son point avec lui ; tant que son point tient la corde, il reste', async ({ page, journal }) => {
    await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
    await mot(page, 'Parcours').click(); await expect(page.locator('#pickAll')).toBeVisible(); await page.waitForTimeout(1300);
    const titre = page.locator('#pickAll .hTi'), vu = () => titre.evaluate(e => +getComputedStyle(e).opacity), point = () => titre.locator('.hPt').evaluate(e => Math.round(e.getBoundingClientRect().width));
    const html = () => page.evaluate(() => document.documentElement.className), descendre = async y => { await page.evaluate(y => { document.getElementById('pick').scrollTop = y; }, y); await page.waitForTimeout(300); };
    const gros = await point();
    for (const y of [0, 30]) {
      await descendre(y); const d = await doigt(page); await d.tirer(56);
      expect(await html(), `page descendue de ${y} : la corde part du point du titre`).toMatch(/clou/);
      expect(await vu(), 'le titre tient la corde : il reste').toBe(1); expect(await point()).toBe(gros);
      await d.tirer(0); await d.lever(); await page.waitForTimeout(500);
    }
    for (const y of [50, 70]) {
      await descendre(y); const d = await doigt(page); await d.tirer(56);
      expect(await html(), `page descendue de ${y} : la corde part du rond`).toMatch(/tendu/); expect(await html()).not.toMatch(/clou/);
      expect(await vu(), 'le titre, caché ou entamé par le fondu, rentre avec les lignes').toBeLessThan(0.6);
      expect(await point(), 'son point rentre avec lui').toBeLessThan(gros);
      await d.tirer(0); await d.lever(); await page.waitForTimeout(600);
      expect(await vu(), 'relâché avant le cran : le titre est revenu').toBe(1); expect(await point()).toBe(gros);
      await expect(page.locator('#pickAll')).toBeVisible(); expect((await place(page)).y, 'la page n\'a pas bougé').toBe(y);
    }
    await descendre(70); const d = await doigt(page); await d.tirer(112); await d.lever();
    await expect(page.locator('#pickAll'), 'passé le cran : retour à l\'accueil').toBeHidden(); await expect.poll(() => restes(page)).toBe(0);
    await expect(page.locator('#pick')).not.toHaveClass(/\bdesc\b/); await expect(mot(page, 'Parcours')).toBeVisible();
    sansErreur(journal);
  });

  test.describe('dans les Réglages, sur un écran court', () => {
    test.use({ viewport: { width: 320, height: 400 } });
    test('d\'une page descendue vers le menu : le titre caché rentre avec les lignes, puis le menu revient', async ({ page, journal }) => {
      await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
      await page.locator('#pick .acctBtn').first().click(); await expect(page.locator('#accAff')).toBeVisible(); await page.waitForTimeout(900);
      await page.locator('#accAff').click(); await expect(page.locator('#accAff')).toBeHidden(); await page.waitForTimeout(1300);
      const titre = page.locator('#accTl'), vu = () => titre.evaluate(e => +getComputedStyle(e).opacity);
      await page.evaluate(() => { document.getElementById('acc').scrollTop = 70; }); await expect(page.locator('#acc')).toHaveClass(/\bdesc\b/);
      expect((await place(page, 'acc')).y, 'la page des réglages est descendue').toBe(70);
      let d = await doigt(page, 300); await d.tirer(56);
      expect(await page.evaluate(() => document.documentElement.className), 'la corde part du rond').not.toMatch(/clou/);
      expect(await vu(), 'le titre caché rentre avec les lignes').toBeLessThan(0.6);
      await d.tirer(0); await d.lever(); await page.waitForTimeout(600); expect(await vu(), 'relâché avant le cran : il est revenu').toBe(1);
      d = await doigt(page, 300); await d.tirer(112); await d.lever();
      await expect(page.locator('#accAff'), 'passé le cran : le menu des Réglages').toBeVisible(); await expect.poll(() => page.evaluate(() => document.querySelectorAll('.filE,.filV,.corde').length)).toBe(0);
      await expect.poll(vu, 'le titre « Réglages » se lit').toBe(1);
      sansErreur(journal);
    });
  });
});

test('« Demander ce parcours » : crème avec son ombre légère, comme les boutons de la page ; il ouvre toujours la demande, le nom cherché déjà écrit', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { user } = await faux.compte('demande@test.invalid', { pseudo: 'Demande' });
  await faux.brancher(page); await connecter(page, user); await ouvrirAccueil(page);
  await mot(page, 'Parcours').click(); await expect(page.locator('#pickAll .hTi > span')).toBeVisible();
  await page.locator('#pickAll .hFind input').fill('Golf de Nulle Part');
  const b = page.locator('#pickAll .hAsk'); await expect(b).toBeVisible();
  const a = await allure(b); expect(a.fond, 'crème').toBe(CREME); expect(a.bord, 'avec son ombre légère').toMatch(OMBRE); expect(a.h).toBe(52);
  expect((await allure(page.locator('#pickAll .hFind'))).fond, 'le champ de recherche, lui, reste gris').not.toBe(CREME);
  await b.click(); await expect(page.locator('#acc')).toHaveClass(/v-bug/); await expect(page.locator('#accBugT')).toHaveValue('Golf de Nulle Part');
  sansErreur(journal);
});

/* ---------- A. Les quatre demandes de francois du 26 décembre ---------- */
const PAGE = 'rgb(236, 228, 210)', ORANGE = 'rgb(228, 87, 46)', CONTOUR = /^rgba\(43, 42, 38, 0\) 0px 1px 8px 0px, rgb\(43, 42, 38\) 0px 0px 0px 1px inset$/;
const ecrit = loc => loc.evaluate(e => { const c = getComputedStyle(e); return `${c.fontSize} ${c.fontWeight}`; });
async function enTitre(loc, quoi) { const a = await allure(loc); expect(a.fond, `${quoi} : couleur de la page`).toBe(PAGE); expect(a.bord, `${quoi} : cerclé d'encre, sans ombre`).toMatch(CONTOUR); return a; }
async function creme(loc, quoi) { const a = await allure(loc); expect(a.fond, `${quoi} : crème`).toBe(CREME); expect(a.bord, `${quoi} : son ombre légère`).toMatch(OMBRE); return a; }
// l'anneau d'encre de la copie qui voyage (.filE), image par image : 0 = bouton crème, 1 = titre cerclé
const suivreAnneau = page => page.evaluate(() => { window.__an = []; const t0 = performance.now(), pas = () => { const c = document.querySelector('.filE'); if (c) { const m = /rgba?\(43, 42, 38(?:, ([\d.]+))?\) 0px 0px 0px [\d.]+px inset/.exec(getComputedStyle(c).boxShadow); window.__an.push(m ? (m[1] === undefined ? 1 : +m[1]) : 0); } if (performance.now() - t0 < 1500) requestAnimationFrame(pas); }; requestAnimationFrame(pas); });

test('le bouton qui monte devenir titre prend son contour d\'encre en fondu, sans saut ; redescendu, il est de nouveau crème', async ({ page, journal }) => {
  await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
  const bouton = mot(page, 'Parcours').locator('.hT'), titre = page.locator('#pickAll .hTi > span');
  await creme(bouton, 'le bouton « Parcours » de l\'accueil');
  await suivreAnneau(page); await mot(page, 'Parcours').click();
  await expect(titre).toBeVisible(); await expect.poll(() => restes(page), 'le mouvement est fini').toBe(0);
  const monte = await page.evaluate(() => window.__an);
  expect(monte.length, 'la copie a voyagé').toBeGreaterThan(3); expect(monte[0], 'elle part crème, sans anneau').toBe(0);
  expect(monte.some(a => a > .02 && a < .98), `l'anneau vient en fondu (${monte.map(a => a.toFixed(2)).join(' ')})`).toBe(true);
  await enTitre(titre, 'arrivé, le titre « Parcours »');
  await suivreAnneau(page); await page.locator('#pickAll .filF').click();
  await expect(page.locator('#pickAll')).toBeHidden(); await expect.poll(() => restes(page)).toBe(0);
  const descend = await page.evaluate(() => window.__an);
  expect(descend[0], 'elle repart cerclée d\'encre').toBe(1); expect(descend.some(a => a > .02 && a < .98), 'l\'anneau s\'en va en fondu').toBe(true);
  await creme(bouton, 'revenu à sa place, le bouton « Parcours »');
  sansErreur(journal);
});

test('Réglages d\'un membre : « Profil » est un bouton entier qui ne porte que son mot ; touché, il monte à la place du titre sans changer de taille ; le statut se lit dans sa page', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { user } = await faux.compte('entier@test.invalid', { pseudo: 'Entier' });
  await faux.brancher(page); await connecter(page, user); await ouvrirAccueil(page);
  await page.locator('#pick .acctBtn').first().click();
  const titre = page.locator('#accTl > span'), t = await enTitre(titre, 'le titre « Réglages »');
  await expect(page.locator('#accMoi'), 'plus de mot de statut à côté du bouton').toHaveText('Profil');
  for (const id of ['accMoi', 'accAff', 'accBug']) { const a = await creme(page.locator(`#${id} > span`), `#${id}`); expect([a.x, a.l, a.h], `#${id} : le bord, la largeur et la hauteur du titre`).toEqual([t.x, t.l, t.h]); expect(await ecrit(page.locator(`#${id} > span`)), 'l\'écriture du titre').toBe(await ecrit(titre)); }
  const ys = await page.locator('#acc .accM > span').evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().top)));
  expect(ys.slice(1).map((y, i) => y - ys[i]), 'les boutons sont à 14 points l\'un de l\'autre').toEqual([66, 66]);
  await page.locator('#accMoi').click(); await expect(titre).toHaveText('Profil');
  const t2 = await enTitre(titre, 'le titre « Profil »'); expect([t2.x, t2.y, t2.l, t2.h], 'même place et même taille que « Réglages »').toEqual([t.x, t.y, t.l, t.h]);
  await expect(page.locator('#accBody .accL').filter({ hasText: 'Statut' }), 'le statut se lit ici').toContainText('Membre');
  await titre.click(); await page.waitForTimeout(400); await expect(titre, 'le titre ne ramène pas en arrière').toHaveText('Profil');
  await page.locator('#accFil').click(); await expect(titre).toHaveText('Réglages');
  sansErreur(journal);
});

test('Découvrir sur un grand iPhone : fermée, les trois catégories sont rapprochées ; ouvertes, leurs sujets ont l\'écriture de leurs boutons', async ({ page, journal }) => {
  await ouvrirAccueil(page); await mot(page, 'Découvrir').click();
  const cat = page.locator('#pickDec .dC > span'); await expect(cat).toHaveCount(3); await expect(page.locator('#pickDec')).toHaveClass(/\bclos\b/);
  const titre = page.locator('#pickDec .hTi > span'), t = await enTitre(titre, 'le titre « Découvrir »');
  const ys = await cat.evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().top)));
  expect(ys.slice(1).map((y, i) => y - ys[i]), 'un bouton tous les 88 points : 36 points entre deux boutons (61 avant le lot)').toEqual([88, 88]);
  for (let i = 0; i < 3; i++) { const a = await creme(cat.nth(i), `catégorie ${i + 1}`); expect(a.h).toBe(52); expect(a.x, 'alignée sous le titre').toBe(t.x); expect(a.l, 'resserrée sur son mot').toBeLessThan(t.l / 2); }
  expect(await page.evaluate(() => { const g = document.querySelector('#pickDec .dGar'); return !g || !g.offsetHeight || g.getBoundingClientRect().bottom <= innerHeight; }), '« Garder Découvrir ? » reste dans l\'écran').toBe(true);
  await page.locator('#pickDec .dC').first().click();
  const sujets = page.locator('#pickDec .dP.op .dU'); await expect(sujets.first()).toBeVisible();
  expect(await ecrit(sujets.first()), 'un sujet a l\'écriture de son bouton').toBe(await ecrit(cat.first())); expect(await ecrit(cat.first())).toBe('17px 600');
  for (const h of await sujets.evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().height)))) expect(h, 'une ligne se touche sans viser : 44 points au moins').toBeGreaterThanOrEqual(44);
  await titre.click({ force: true }); await page.waitForTimeout(400); await expect(page.locator('#pickDec'), 'le titre ne ramène pas en arrière').toBeVisible();
  sansErreur(journal);
});

test.describe('Statistiques : les catégories en boutons', () => {
  const ouvrir = async page => { const faux = await fauxSupabase(), { user } = await faux.compte('boutons@test.invalid', { pseudo: 'Boutons' });
    await faux.brancher(page); await connecter(page, user); await ouvrirAccueil(page); await mot(page, 'Statistiques').click();
    await page.locator('#pickMb [data-a="exemple"]').click(); await expect(page.locator('#pickMb .mbSt')).toHaveCount(6); await expect(page.locator('#pickMb .mbSu:not([hidden]) .mbSt').first()).toBeVisible(); };
  test('crème avec leur ombre, resserrées sur leur mot, sans flèche ; une catégorie ouverte le reste, son point passe à l\'orange ; toute la ligne se touche', async ({ page, journal }) => {
    await ouvrir(page);
    const titre = page.locator('#pickMb .hTi > span'), t = await enTitre(titre, 'le titre « Statistiques »');
    await expect(page.locator('#pickMb .mbSt .ch'), 'plus de flèche au bout de la ligne').toHaveCount(0);
    const vus = page.locator('#pickMb .mbSu:not([hidden]) .mbSt'), n = await vus.count(); expect(n, 'l\'exemple montre ses catégories').toBeGreaterThanOrEqual(3);
    for (let i = 0; i < n; i++) { const s = vus.nth(i).locator('span'), a = await creme(s, `catégorie ${i + 1}`); expect(a.h).toBe(52); expect(a.x, 'alignée sous le titre').toBe(t.x); expect(a.l, 'resserrée sur son mot').toBeLessThan(t.l * .7); expect(await ecrit(s), 'l\'écriture des catégories de Découvrir').toBe('17px 600'); }
    const ys = await vus.evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().top)));
    for (let i = 1; i < n; i++) expect(ys[i] - ys[i - 1], 'fermées : un bouton tous les 66 points').toBe(66);
    const point = k => page.locator(`#pickMb .mbSt[data-v="${k}"] i`).evaluate(e => getComputedStyle(e).backgroundColor);
    expect(await point('pa'), 'fermée : un petit rond vide').toBe(PAGE);
    await page.locator('#pickMb .mbSt[data-v="pa"] span').click();
    await expect(page.locator('#pickMb .mbSt[data-v="pa"]')).toHaveAttribute('aria-expanded', 'true'); await expect.poll(() => point('pa'), 'ouverte : son point est orange').toBe(ORANGE);
    await expect(page.locator('#mb-pa')).not.toBeEmpty();
    const je = page.locator('#pickMb .mbSt[data-v="je"]'); await je.scrollIntoViewIfNeeded();
    const l = await je.evaluate(e => e.getBoundingClientRect().width); await je.click({ position: { x: l - 12, y: 33 } }); // au bout de la ligne, loin du bouton : elle se touche aussi
    await expect(je).toHaveAttribute('aria-expanded', 'true'); await expect(page.locator('#pickMb .mbSt[data-v="pa"]'), '« Parties » reste ouverte').toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#pickMb .mbCt.o')).toHaveCount(2);
    await je.locator('span').click(); await expect(je).toHaveAttribute('aria-expanded', 'false'); await expect.poll(() => point('je')).toBe(PAGE);
    await page.evaluate(() => { document.getElementById('pick').scrollTop = 0; }); await titre.click({ force: true }); await page.waitForTimeout(400);
    await expect(page.locator('#pickMb'), 'le titre ne ramène pas en arrière').toBeVisible();
    await page.locator('#pickMb .filF').click(); await expect(page.locator('#pickMb')).toBeHidden(); await expect(mot(page, 'Statistiques')).toBeVisible();
    sansErreur(journal);
  });
  test.describe('à 320 points de large', () => {
    test.use({ viewport: { width: 320, height: 568 } });
    for (const [langue, code] of LANGUES) test.describe(langue, () => {
      test.use({ locale: code });
      test('chaque catégorie tient dans l\'écran, son mot entier dans son bouton', async ({ page, journal }) => {
        const faux = await fauxSupabase(), { user } = await faux.compte('boutons@test.invalid', { pseudo: 'Boutons' });
        await faux.brancher(page); await connecter(page, user); await ouvrirAccueil(page); await page.locator('#pickList [data-act="membre"]').click();
        await page.locator('#pickMb [data-a="exemple"]').click(); await expect(page.locator('#pickMb .mbSt')).toHaveCount(6);
        const L = await page.locator('#pickMb .mbSu:not([hidden]) .mbSt span').evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const m = g.getBoundingClientRect();
          return { mot: e.textContent, dedans: r.right <= innerWidth - 24 + .5, entier: m.left >= r.left + 21.5 && m.right <= r.right - 21.5 && e.scrollWidth <= e.clientWidth + 1 }; }));
        expect(L.length).toBeGreaterThanOrEqual(3);
        for (const c of L) { expect(c.dedans, `« ${c.mot} » : le bouton reste dans la colonne`).toBe(true); expect(c.entier, `« ${c.mot} » : le mot tient dans son bouton`).toBe(true); }
        sansErreur(journal);
      });
    });
  });
});

test('Réglages : le champ où l\'on écrit est cerclé de vermillon, le titre seul garde le trait d\'encre ; au repos le champ n\'a pas de trait', async ({ page, journal }) => {
  await ouvrirAccueil(page); await page.locator('#pick .acctBtn').first().click(); await page.locator('#accIn').click(); await page.locator('#accMl').click();
  const champ = page.locator('#accMail'), titre = page.locator('#accTl > span'); await expect(titre).toHaveText('Ton e-mail'); await expect(champ).toBeVisible();
  await enTitre(titre, 'le titre « Ton e-mail »');
  await page.locator('#accBody').click({ position: { x: 5, y: 300 } }); // le doigt posé ailleurs : le champ est au repos
  if (await champ.evaluate(e => e === document.activeElement)) await champ.evaluate(e => e.blur());
  expect((await allure(champ)).bord, 'au repos : crème, sans trait').toBe('none'); expect((await allure(champ)).fond).toBe(CREME);
  await champ.click(); await page.keyboard.type('nora@exemple');
  const a = await allure(champ); expect(a.bord, 'pendant la saisie : un cercle vermillon').toBe(`${ORANGE} 0px 0px 0px 1.5px inset`); expect(a.fond).toBe(CREME);
  expect((await allure(titre)).bord, 'le titre, lui, ne change pas').toMatch(CONTOUR);
  sansErreur(journal);
});

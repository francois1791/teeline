// Lot 157 (25 et 26 décembre) : les boutons de l'accueil, et le bouton qui devient le titre (choix de francois).
//  - le bouton clair de l'app est crème, avec une ombre légère (son dernier mot, le 26 : « Remet ombre légère et les boutons blanc », « Crème pas blanc ») ;
//    seul le bouton d'une partie (« Reprendre », « Revoir ») est à l'encre ; en partie, les ronds, les clubs et les touches sont ceux d'avant le lot ;
//  - le bouton touché sur l'accueil monte et reste, entier, le titre de sa page. Lot 162 (26 décembre, demande de francois) : ce titre ne se touche plus,
//    seul le rond ramène en arrière, et il se distingue des boutons par son dessin (son choix : « contour à l'encre ») : couleur de la page, cerclé d'encre, sans ombre ;
//  - le bouton retour est un rond dans le coin en haut à gauche, à la place du logo ; il reste à l'écran quand la page défile, et ce qui passe en haut s'efface sous un fondu couleur de page ;
//    ce que le fondu cache ne se touche pas ;
//  - Réglages : que des boutons. Lot 162 : les mots sont des boutons entiers, de la taille du titre (« dans réglages tout pèse pareil ») ;
//  - le retour du pouce : d'une page des réglages à une autre, le rond ne bouge pas ;
//  - rien de coupé à 320 points dans les cinq langues (« Informar de un problema » serre ses marges).
// Rien ne sort du banc : faux Supabase (base locale), adresses en .invalid.
import { test, expect, rapide, CHEMIN, versLatLon, marche, gps, coup, ouvrirAccueil, ouvrirParcours, demarrerPartie, menuPartie, sansBulleAuto, sansErreur } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);

const CREME = 'rgb(247, 242, 228)', ENCRE = 'rgb(43, 42, 38)', OMBRE = /^rgba\(43, 42, 38, 0\.16\) 0px 1px 8px 0px$/;
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom, exact: true });
const allure = loc => loc.evaluate(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return { fond: c.backgroundColor, bord: c.boxShadow, taille: c.fontSize, h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width) }; });
// le titre d'une page (lot 162) : la forme du bouton entier, couleur de la page, cerclée d'un trait d'encre, sans ombre (la première, transparente, sert au fondu du bouton qui monte)
const PAGE = 'rgb(236, 228, 210)', CONTOUR = /^rgba\(43, 42, 38, 0\) 0px 1px 8px 0px, rgb\(43, 42, 38\) 0px 0px 0px 1px inset$/;
async function enTitre(loc, quoi) { const a = await allure(loc); expect(a.fond, `${quoi} : couleur de la page`).toBe(PAGE); expect(a.bord, `${quoi} : cerclé d'encre, sans ombre`).toMatch(CONTOUR); return a; }
// un bouton clair : crème, avec son ombre légère
async function creme(loc, quoi) { const a = await allure(loc); expect(a.fond, `${quoi} : crème`).toBe(CREME); expect(a.bord, `${quoi} : son ombre légère`).toMatch(OMBRE); return a; }
// le mot tient dans son bouton : ses lettres ne touchent pas les bords, rien n'est coupé
const tient = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let g = 1e9, d = -1e9;
  for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const a = document.createRange(); a.selectNodeContents(n); for (const t of a.getClientRects()) { g = Math.min(g, t.left); d = Math.max(d, t.right); } }
  return d > g && g >= r.left + 11.5 && d <= r.right - 11.5 && e.scrollWidth <= e.clientWidth + 1; });
const logo = (page, ou = '#pick') => page.evaluate(ou => { const e = document.querySelector(`${ou} .hHd .tlLogo`); return e && e.getClientRects().length ? getComputedStyle(e).visibility : 'absent'; }, ou);
const restes = page => page.evaluate(() => document.querySelectorAll('.filE,.filV,.corde').length + (document.getElementById('pick').classList.contains('busy') ? 100 : 0));
const anime = page => page.emulateMedia({ reducedMotion: 'no-preference' });
// un doigt posé sur le trait, tiré vers la droite ; « lever » le relâche
async function doigt(page, y = 560, x = 24) {
  const c = await page.context().newCDPSession(page), pt = X => [{ x: X, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }]; let ici = x;
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x) });
  return {
    async tirer(dx, ms = 220) { const de = ici, n = 10; for (let i = 1; i <= n; i++) { ici = de + (x + dx - de) * i / n; await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(ici) }); await page.waitForTimeout(ms / n); } await page.waitForTimeout(140); },
    async lever() { await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); },
  };
}

test('l\'accueil : chaque mot est un bouton crème avec son ombre légère ; seul le bouton d\'une partie est à l\'encre', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  for (const nom of ['Parcours', 'Découvrir']) {
    const a = await creme(mot(page, nom).locator('.hT'), nom);
    expect(a.taille, 'l\'écriture du bouton, un point de plus').toBe('18px'); expect(a.h).toBe(52);
  }
  await creme(page.locator('#pick .acctBtn').first(), 'le rond des Réglages');
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 7)[2])); await coup(page);
  await ouvrirAccueil(page);
  const rep = page.locator('#pickList .hRp .hT'); await expect(rep).toBeVisible(); await expect(rep).toHaveText('Reprendre');
  const e = await allure(rep); expect(e.fond, '« Reprendre » : à l\'encre').toBe(ENCRE); expect(e.bord, 'sans ombre').toBe('none');
  await creme(mot(page, 'Parcours').locator('.hT'), '« Parcours », même avec une partie en cours');
  sansErreur(journal);
});

for (const calme of [true, false]) test(`${calme ? 'moins d\'animations' : 'animé'} : le bouton touché devient le titre, entier ; le rond retour prend la place du logo ; le titre ne se touche pas, le rond ramène à l'accueil`, async ({ page, journal }) => {
  await page.emulateMedia({ reducedMotion: calme ? 'reduce' : 'no-preference' });
  await ouvrirAccueil(page); await page.waitForTimeout(calme ? 100 : 900);
  for (const [nom, id] of [['Parcours', 'pickAll'], ['Découvrir', 'pickDec']]) {
    const b = await allure(mot(page, nom).locator('.hT')), titre = page.locator(`#${id} .hTi > span`), rond = page.locator(`#${id} .filF`);
    for (const passe of [1, 2]) {
      await mot(page, nom).click();
      await expect(titre).toBeVisible(); await expect.poll(() => restes(page), 'le mouvement est fini').toBe(0);
      const t = await enTitre(titre, `le titre « ${nom} »`);
      expect(t.x, 'le titre a la forme du bouton entier : même bord gauche').toBe(b.x); expect(t.l, 'même largeur').toBe(b.l); expect(t.h).toBe(52); expect(t.taille).toBe('18px');
      await expect(titre).toHaveText(nom);
      await expect(page.getByRole('heading', { level: 1, name: nom, exact: true }), 'un titre pour VoiceOver, pas un bouton').toBeVisible();
      await expect(page.locator(`#${id}`).getByRole('button', { name: nom, exact: true })).toHaveCount(0);
      expect(await page.locator(`#${id} .hTi`).evaluate(e => getComputedStyle(e).cursor), 'rien ne dit qu\'il se touche').not.toBe('pointer');
      await expect(rond).toBeVisible(); await expect.poll(async () => (await allure(rond)).l, 'le rond a fini de grossir (il dépasse un peu sa taille, puis revient)').toBe(44); const r = await creme(rond, 'le rond retour');
      expect([r.l, r.h], 'un rond de 44 points').toEqual([44, 44]); expect(r.x + r.l, 'dans le coin, à gauche du titre').toBeLessThanOrEqual(t.x); expect(r.y + r.h, 'au-dessus du titre').toBeLessThan(t.y);
      await expect(rond).toHaveAttribute('aria-label', 'Retour · Accueil');
      await expect.poll(() => logo(page), 'une page n\'a pas de logo, ni pour l\'œil ni pour VoiceOver').toBe('hidden');
      await titre.click(); await page.waitForTimeout(calme ? 250 : 800); // le titre touché : rien ne bouge, la page reste
      await expect(page.locator(`#${id}`), 'le titre ne ramène plus en arrière').toBeVisible(); expect(await restes(page)).toBe(0); expect((await allure(titre)).y).toBe(t.y);
      await rond.click();
      await expect(page.locator(`#${id}`)).toBeHidden(); await expect(mot(page, nom)).toBeVisible();
      await expect.poll(() => restes(page), 'rien ne reste à l\'écran').toBe(0);
      await expect.poll(async () => (await allure(mot(page, nom).locator('.hT'))).y, 'le bouton est revenu à sa place').toBe(b.y);
      await expect.poll(() => logo(page)).toBe('visible');
    }
  }
  sansErreur(journal);
});

test('page descendue : le rond retour reste à l\'écran, ce qui passe en haut s\'efface sous un fondu ; le retour ramène en haut de l\'accueil', async ({ page, journal }) => {
  await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
  const y0 = (await allure(mot(page, 'Parcours').locator('.hT'))).y;
  await mot(page, 'Parcours').click(); const rond = page.locator('#pickAll .filF'), titre = page.locator('#pickAll .hTi > span');
  await expect(rond).toBeVisible(); await expect.poll(() => restes(page)).toBe(0); const r0 = await allure(rond);
  await page.evaluate(() => { document.getElementById('pick').scrollTop = 72; });
  const [r, t] = [await allure(rond), await allure(titre)];
  expect([r.x, r.y], 'le rond n\'a pas bougé').toEqual([r0.x, r0.y]); expect(Math.abs(t.y + t.h / 2 - (r.y + r.h / 2)), 'le titre passe à sa hauteur').toBeLessThan(12);
  // le haut de l'écran : un fondu couleur de page sur toute la largeur, plein jusque sous le rond, posé seulement quand la page a défilé ; le bout du trait est redessiné sous le rond
  const haut = () => page.evaluate(() => { const pk = document.getElementById('pick'), f = getComputedStyle(pk, '::after'), b = getComputedStyle(pk.querySelector('#pickAll .filR'), '::after');
    return { desc: pk.classList.contains('desc'), fondu: f.content !== 'none' && f.position === 'fixed' ? Math.round(parseFloat(f.height)) : 0, large: f.content !== 'none' ? Math.round(parseFloat(f.width)) : 0, image: f.backgroundImage.slice(0, 15), bout: b.content !== 'none' ? Math.round(parseFloat(b.height)) : 0 }; });
  await expect.poll(async () => (await haut()).desc, 'la page a défilé : fil.js le dit').toBe(true);
  const h = await haut(), large = page.viewportSize().width;
  expect(h.fondu, 'le fondu descend 14 points sous le rond').toBe(r.y + r.h + 14); expect(h.large, 'sur toute la largeur').toBe(large); expect(h.image).toBe('linear-gradient');
  expect(h.bout, 'le trait touche toujours le rond : son bout est redessiné').toBe(36);
  expect(t.y + t.h, 'le titre, passé sous le rond, est sous le fondu').toBeLessThanOrEqual(h.fondu);
  // aucune ligne ne s'arrête à nu contre le rond : tout ce qui est à sa hauteur est sous le fondu (rien ne passe au-dessus de lui dans la page)
  const dessus = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('#pickAll *')].filter(e => !e.closest('.filR')).map(e => +getComputedStyle(e).zIndex || 0)));
  expect(dessus, 'rien dans la page ne passe par-dessus le fondu').toBeLessThan(7);
  await page.evaluate(() => { document.getElementById('pick').scrollTop = 0; });
  await expect.poll(async () => (await haut()).desc, 'revenue en haut : plus de fondu, rien ne change dans les mouvements').toBe(false); expect((await haut()).fondu).toBe(0);
  await page.evaluate(() => { document.getElementById('pick').scrollTop = 400; });
  await rond.click();
  await expect(page.locator('#pickAll')).toBeHidden(); await expect(mot(page, 'Parcours')).toBeVisible(); await expect(mot(page, 'Découvrir')).toBeVisible();
  await expect.poll(() => restes(page)).toBe(0);
  await expect.poll(() => page.evaluate(() => document.getElementById('pick').scrollTop)).toBe(0);
  await expect.poll(async () => (await allure(mot(page, 'Parcours').locator('.hT'))).y).toBe(y0);
  sansErreur(journal);
});

test('page descendue : ce qui est caché sous le fondu ne se touche pas ; le rond retour et la roue des réglages, eux, se touchent', async ({ page, journal }) => {
  await ouvrirAccueil(page); await mot(page, 'Parcours').click(); const rond = page.locator('#pickAll .filF'), pk = page.locator('#pick');
  await expect(rond).toBeVisible(); await expect.poll(() => restes(page)).toBe(0);
  const descendre = async y => { await page.evaluate(y => { document.getElementById('pick').scrollTop = y; }, y); await expect(pk).toHaveClass(/\bdesc\b/); };
  // sous la partie pleine du fondu, ce qui se touche : l'en-tête et le rond, rien d'autre (une ligne, le titre ou le champ de recherche cachés ne prennent plus l'appui)
  const caches = () => page.evaluate(() => { const f = getComputedStyle(document.getElementById('pick'), '::after'), plein = parseFloat(f.height) - 10, vus = new Set();
    for (let y = 2; y < plein - 1; y += 4) for (let x = 4; x < innerWidth; x += 12) { const e = document.elementFromPoint(x, y), b = e && e.closest('button,a,input,select,textarea,label,[role=button],summary');
      if (b && !b.closest('.hHd,.filR')) vus.add(`${b.tagName} ${b.className}`.trim()); }
    return [...vus]; });
  for (const y of [40, 100, 180, 260, 600]) { await descendre(y); expect(await caches(), `page descendue de ${y} : rien de caché ne se touche`).toEqual([]); }
  await descendre(260); await page.mouse.click(200, 34); await page.mouse.click(72, 38); await page.waitForTimeout(400);
  await expect(page.locator('#pickAll'), 'un appui dans le haut de l\'écran n\'ouvre rien').toBeVisible(); await expect(pk).toHaveClass(/\ball\b/);
  expect(await page.evaluate(() => [Math.round(document.getElementById('pick').scrollTop), document.activeElement.tagName]), 'la page n\'a pas bougé, le champ de recherche caché n\'a pas pris le curseur').toEqual([260, 'BODY']);
  // la page défile encore quand le doigt se pose sur le haut de l'écran : l'écran qui prend les appuis fait partie de la page (il n'est pas fixe)
  expect(await page.evaluate(() => { const b = getComputedStyle(document.querySelector('#pickAll .filR'), '::before'); return [b.position, b.pointerEvents, Math.round(parseFloat(b.width))]; }), 'l\'écran des appuis : dans la page, large comme elle').toEqual(['absolute', 'auto', Math.min(page.viewportSize().width, 440)]);
  // la roue des réglages se touche tant qu'on la voit
  await descendre(20); const roue = await page.locator('#pick .hHd .acctBtn').boundingBox(), [x, y] = [roue.x + roue.width / 2, roue.y + roue.height / 2];
  expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest('.acctBtn'), [x, y]), 'la roue est sous le doigt').toBe(true);
  await page.mouse.click(x, y); await expect(page.locator('#acc')).toBeVisible(); await page.locator('#accX').click(); await expect(page.locator('#acc')).toBeHidden();
  // le rond retour aussi
  await descendre(260); await rond.click(); await expect(page.locator('#pickAll')).toBeHidden(); await expect(mot(page, 'Parcours')).toBeVisible();
  sansErreur(journal);
});

test('Réglages : que des boutons. Le titre a la forme du bouton entier, cerclé d\'encre, et reste un titre pour VoiceOver ; les mots sont des boutons entiers, de sa taille', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  await page.locator('#pick .acctBtn').first().click();
  const titre = page.locator('#accTl > span'), rond = page.locator('#accFil');
  await expect(page.locator('#acc')).toHaveClass(/\bbt\b/);
  const t = await enTitre(titre, 'le titre « Réglages »'); expect(t.h).toBe(52); expect(t.taille).toBe('18px');
  await expect(page.getByRole('heading', { level: 1, name: 'Réglages' })).toBeVisible();
  await expect(rond).toHaveAttribute('aria-label', 'Retour · Accueil'); await creme(rond, 'le rond retour');
  await expect.poll(() => logo(page, '#acc')).toBe('hidden');
  for (const [id, nom] of [['accIn', 'Devenir membre'], ['accAff', 'Affichage'], ['accBug', 'Signaler un problème']]) {
    const a = await creme(page.locator(`#${id} > span`), nom);
    expect(a.taille, `${nom} : l'écriture du titre`).toBe('18px'); expect(a.h).toBe(52); expect(a.x, 'aligné sous le titre').toBe(t.x); expect(a.l, 'entier : la largeur du titre').toBe(t.l);
    await expect(page.locator(`#${id}`)).toHaveText(nom);
  }
  await page.locator('#accAff').click();
  await expect(titre).toHaveText('Affichage'); const t2 = await enTitre(titre, 'le titre « Affichage »');
  expect([t2.x, t2.y, t2.l, t2.h], 'le bouton touché est monté à la place du titre sans changer de taille').toEqual([t.x, t.y, t.l, t.h]);
  await expect(rond).toHaveAttribute('aria-label', 'Retour · Réglages');
  await titre.click(); await page.waitForTimeout(500); // le titre ne se touche plus : la page reste
  await expect(titre, 'le titre ne ramène plus en arrière').toHaveText('Affichage');
  expect(await page.locator('#accTl').evaluate(e => getComputedStyle(e).cursor)).not.toBe('pointer');
  await rond.click();
  await expect(titre).toHaveText('Réglages'); await expect(page.locator('#accAff')).toBeVisible();
  await rond.click();
  await expect(page.locator('#acc')).toBeHidden(); await expect(mot(page, 'Parcours')).toBeVisible();
  sansErreur(journal);
});

test.describe('le retour du pouce', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'les doigts simulés n\'existent que dans Chromium');
  test('d\'une page des réglages à une autre le rond retour ne bouge pas ; vers l\'accueil il s\'en va avec la page', async ({ page, journal }) => {
    await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
    await page.locator('#pick .acctBtn').first().click(); await page.waitForTimeout(1300);
    await page.locator('#accAff').click(); await expect(page.locator('#accTl')).toHaveText('Affichage'); await page.waitForTimeout(1300);
    const bouge = () => page.evaluate(() => document.getElementById('accFil').getAnimations().length);
    let d = await doigt(page); await d.tirer(60);
    expect(await bouge(), 'sous le pouce, dans « Affichage » : le rond reste').toBe(0); expect(await logo(page, '#acc'), 'et le logo ne revient pas').toBe('hidden');
    await d.tirer(112); await d.lever();
    await expect(page.locator('#accTl')).toHaveText('Réglages'); await page.waitForTimeout(1300);
    await expect(page.locator('#accFil')).toBeVisible();
    d = await doigt(page); await d.tirer(60);
    expect(await bouge(), 'sous le pouce, dans « Réglages » : le rond s\'en va avec la page').toBeGreaterThan(0);
    await d.tirer(112); await d.lever();
    await expect(page.locator('#acc')).toBeHidden(); await expect(mot(page, 'Parcours')).toBeVisible();
    await expect.poll(() => restes(page)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.className)).not.toMatch(/tire|tendu/);
    sansErreur(journal);
  });
  test('d\'une page ouverte par un bouton : le titre redescend à sa place de bouton', async ({ page, journal }) => {
    await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
    const b = await allure(mot(page, 'Parcours').locator('.hT'));
    await mot(page, 'Parcours').click(); await expect(page.locator('#pickAll')).toBeVisible(); await page.waitForTimeout(1300);
    let d = await doigt(page, 420); await d.tirer(40); await d.lever(); await page.waitForTimeout(500);
    await expect(page.locator('#pickAll'), 'lâché avant le cran : la page reste').toBeVisible(); await expect(page.locator('#pickAll .filF')).toBeVisible();
    expect(await page.locator('#pickAll .filF').evaluate(e => getComputedStyle(e).opacity), 'et son rond retour est revenu').toBe('1');
    d = await doigt(page, 420); await d.tirer(112); await d.lever();
    await expect(page.locator('#pickAll')).toBeHidden();
    await expect.poll(() => restes(page)).toBe(0);
    await expect.poll(async () => (await allure(mot(page, 'Parcours').locator('.hT'))).y).toBe(b.y);
    sansErreur(journal);
  });
  test('page descendue : la corde part du rond, le point du titre reste sous le fondu ; page en haut, elle part du point', async ({ page, journal }) => {
    await anime(page); await ouvrirAccueil(page); await page.waitForTimeout(900);
    await mot(page, 'Parcours').click(); await expect(page.locator('#pickAll')).toBeVisible(); await page.waitForTimeout(1300);
    const html = () => page.evaluate(() => document.documentElement.className);
    let d = await doigt(page, 420); await d.tirer(40);
    expect(await html(), 'page en haut : la corde part du point du titre').toMatch(/tendu/); expect(await html()).toMatch(/clou/);
    await d.lever(); await page.waitForTimeout(600); expect(await html(), 'relâché : plus rien').not.toMatch(/tire|tendu|clou/);
    await page.evaluate(() => { document.getElementById('pick').scrollTop = 50; }); await expect(page.locator('#pick')).toHaveClass(/\bdesc\b/);
    d = await doigt(page, 420); await d.tirer(40);
    expect(await html(), 'page descendue : le point du titre est sous le fondu, la corde part du rond').toMatch(/tendu/); expect(await html()).not.toMatch(/clou/);
    const z = await page.evaluate(() => ({ corde: getComputedStyle(document.querySelector('.corde')).zIndex, bout: getComputedStyle(document.querySelector('#pickAll .filR'), '::after').visibility }));
    expect(z.corde, 'la corde passe par-dessus le fondu').toBe('8'); expect(z.bout, 'et remplace le bout de trait').toBe('hidden');
    await d.lever(); await page.waitForTimeout(600);
    await expect(page.locator('#pickAll'), 'lâché avant le cran : la page reste, descendue').toBeVisible(); await expect(page.locator('#pick')).toHaveClass(/\bdesc\b/);
    d = await doigt(page, 420); await d.tirer(112); await d.lever();
    await expect(page.locator('#pickAll')).toBeHidden(); await expect.poll(() => restes(page)).toBe(0);
    await expect(page.locator('#pick')).not.toHaveClass(/\bdesc\b/);
    sansErreur(journal);
  });
});

test('les réglages ouverts par-dessus une partie : le logo ne passe pas à l\'écran, le rond ramène à la carte de score', async ({ page, journal }) => {
  await anime(page);
  await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 7)[2])); await coup(page);
  await expect(page.locator('#gBot')).not.toHaveClass(/note/, { timeout: 9000 });
  await menuPartie(page, 'carte'); await expect(page.locator('#bMem')).toBeVisible();
  await page.locator('#bMem').click();
  // pendant toute l'ouverture, image par image
  const vu = await page.evaluate(() => new Promise(ok => { const o = new Set(), t0 = performance.now(), pas = () => { const e = document.querySelector('#acc .hHd .tlLogo'); o.add(e && !document.getElementById('acc').hidden ? getComputedStyle(e).visibility : 'fermé'); performance.now() - t0 < 900 ? requestAnimationFrame(pas) : ok([...o]); }; pas(); }));
  expect(vu.filter(v => v !== 'fermé'), 'le logo reste caché du début à la fin').toEqual(['hidden']);
  await expect(page.locator('#accTl')).toHaveText('Devenir membre'); await expect(page.locator('#accFil')).toBeVisible();
  await page.locator('#accFil').click();
  await expect(page.locator('#acc')).toBeHidden(); await expect(page.locator('#bMem')).toBeVisible();
  sansErreur(journal);
});

test.describe('premier lancement', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('de la bienvenue à la connexion et retour : le trait raccourcit jusqu\'au rond d\'un seul mouvement, sans être coupé', async ({ page, journal }) => {
    await anime(page); await page.goto(CHEMIN);
    await expect(page.locator('#acc.bv')).toBeVisible(); await page.waitForTimeout(1500);
    const haut = () => page.locator('#acc .hLn').evaluate(e => Math.round(e.getBoundingClientRect().top));
    const coupe = () => page.evaluate(() => new Promise(ok => { let n = 0; const t0 = performance.now(), pas = () => { const l = document.querySelector('#acc .hLn'); if (l && l.getAnimations().some(a => a.effect.getKeyframes().some(k => 'clipPath' in k))) n++; performance.now() - t0 < 1100 ? requestAnimationFrame(pas) : ok(n); }; pas(); }));
    expect(await haut(), 'la bienvenue : le trait part du bord de l\'écran').toBeLessThanOrEqual(0);
    await expect(page.locator('#accFil')).toBeHidden();
    await page.locator('#accMl').click();
    expect(await coupe(), 'vers la connexion : le trait n\'est jamais coupé').toBe(0);
    await expect(page.locator('#accTl')).toHaveText('Ton e-mail'); await expect(page.locator('#accFil')).toBeVisible();
    const r = await allure(page.locator('#accFil'));
    expect(await haut(), 'le trait finit sous le rond').toBeGreaterThan(r.y); expect(await haut()).toBeLessThan(r.y + r.h);
    await enTitre(page.locator('#accTl > span'), 'le titre « Ton e-mail »');
    await page.locator('#accFil').click();
    expect(await coupe(), 'au retour non plus').toBe(0);
    await expect(page.locator('#acc.bv')).toBeVisible(); await expect(page.locator('#accFil')).toBeHidden();
    await expect.poll(haut).toBeLessThanOrEqual(0);
    await expect.poll(() => logo(page, '#acc')).toBe('visible');
    sansErreur(journal);
  });
});

test.describe('à 320 points de large', () => {
  test.use({ viewport: { width: 320, height: 568 } });
  for (const [langue, code] of [['français', 'fr-FR'], ['anglais', 'en-GB'], ['allemand', 'de-DE'], ['espagnol', 'es-ES'], ['italien', 'it-IT']]) test.describe(langue, () => {
    test.use({ locale: code });
    test('les boutons de l\'accueil, les titres et les boutons des Réglages se lisent en entier, dans l\'écran', async ({ page, journal }) => {
      await ouvrirAccueil(page);
      const dans = async (loc, quoi) => { expect(await tient(loc), `${quoi} : le mot tient dans son bouton`).toBe(true); const a = await allure(loc); expect(a.x, quoi).toBeGreaterThanOrEqual(0); expect(a.x + a.l, `${quoi} : dans l'écran`).toBeLessThanOrEqual(320 - 8); };
      const N = await page.locator('#pickList .hT').count(); expect(N).toBe(2);
      for (let i = 0; i < N; i++) await dans(page.locator('#pickList .hT').nth(i), `bouton ${i + 1} de l'accueil`);
      for (const [i, id] of [[0, 'pickAll'], [1, 'pickDec']]) {
        // « Parcours » est le premier, « Découvrir » le second (téléphone qui a déjà passé la bienvenue)
        await page.locator('#pickList .hL').nth(i).click(); const titre = page.locator(`#${id} .hTi > span`);
        await expect(titre).toBeVisible(); await dans(titre, `titre de ${id}`);
        if (id === 'pickDec') for (let k = 0; k < 3; k++) await dans(page.locator('#pickDec .dC > span').nth(k), `catégorie ${k + 1} de Découvrir`);
        await page.locator(`#${id} .filF`).click(); await expect(page.locator(`#${id}`)).toBeHidden();
      }
      await page.locator('#pick .acctBtn').first().click();
      await dans(page.locator('#accTl > span'), 'titre des Réglages');
      for (const id of ['accIn', 'accAff', 'accBug']) await dans(page.locator(`#${id} > span`), `bouton ${id}`);
      for (const id of ['accAff', 'accBug', 'accIn']) {
        await page.locator(`#${id}`).click(); await expect(page.locator(`#${id}`)).toBeHidden();
        await dans(page.locator('#accTl > span'), `titre de la page ouverte par ${id}`);
        await page.locator('#accFil').click(); await expect(page.locator(`#${id}`)).toBeVisible();
      }
      sansErreur(journal);
    });
  });
});

test.describe('Découvrir sur le petit iPhone', () => {
  test.use({ viewport: { width: 320, height: 568 } });
  test('une catégorie ou un sujet qu\'on ouvre se pose juste sous le fondu du haut ; le titre est tout entier caché', async ({ page, journal }) => {
    await ouvrirAccueil(page);
    await mot(page, 'Découvrir').click(); const titre = page.locator('#pickDec .hTi > span'); await expect(titre).toBeVisible(); await expect.poll(() => restes(page)).toBe(0);
    const rond = await allure(page.locator('#pickDec .filF')), plein = rond.y + rond.h + 4, bas = rond.y + rond.h + 14; // le fondu : plein jusqu'à 4 points sous le rond, fini 10 points plus bas
    const ou = sel => page.locator(sel).evaluate(e => { const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; });
    await page.locator('#pickDec .dC').nth(0).click();
    await expect.poll(async () => (await ou('#pickDec .dC[aria-expanded="true"] > span'))[0], 'la catégorie ouverte : juste sous le fondu').toBeGreaterThanOrEqual(bas);
    expect((await ou('#pickDec .dC[aria-expanded="true"] > span'))[0], 'et pas plus bas que sa bande (7 points de marge au-dessus du bouton)').toBeLessThanOrEqual(bas + 12);
    expect((await ou('#pickDec .hTi > span'))[1], 'le titre est tout entier sous le fondu plein').toBeLessThanOrEqual(plein);
    const cache = await ou('#pickDec .hTi > span'); await page.mouse.click(160, Math.max(4, (cache[0] + cache[1]) / 2)); await page.waitForTimeout(400); // caché, le titre « Découvrir · Retour » ne se touche plus
    await expect(page.locator('#pickDec')).toBeVisible(); await expect(page.locator('#pickDec .dC[aria-expanded="true"]')).toHaveCount(1);
    await page.locator('#pickDec .dU').nth(0).click(); // le premier sujet garde son bouton au-dessus de lui
    await expect.poll(async () => (await ou('#pickDec .dC[aria-expanded="true"] > span'))[0]).toBeGreaterThanOrEqual(bas);
    expect((await ou('#pickDec .dC[aria-expanded="true"] > span'))[0], 'premier sujet : la catégorie ne bouge pas').toBeLessThanOrEqual(bas + 12);
    await page.locator('#pickDec .dU').nth(2).click();
    await expect.poll(async () => (await ou('#pickDec .dU[aria-expanded="true"]'))[0], 'un autre sujet : il se pose à son tour sous le fondu').toBeLessThanOrEqual(bas + 8);
    expect((await ou('#pickDec .dU[aria-expanded="true"]'))[0]).toBeGreaterThanOrEqual(bas);
    sansErreur(journal);
  });
});

test('en partie : les ronds sont crème avec leur ombre ; les clubs et les touches claires sont ceux d\'avant le lot', async ({ page, journal }) => {
  const faux = await fauxSupabase();
  const { user } = await faux.compte('creme@test.invalid', { pseudo: 'Creme' });
  await faux.brancher(page); await connecter(page, user);
  await ouvrirParcours(page, 'phare');
  for (const id of ['chg', 'mFav', 'mSty', 'explore']) await creme(page.locator(`#${id}`), `écran de départ, rond #${id}`);
  await demarrerPartie(page);
  await creme(page.locator('#bOpt'), 'le rond « ··· »');
  await gps(page, versLatLon('phare', marche('phare', 1, 7)[2])); await coup(page);
  await expect(page.locator('#gBot')).not.toHaveClass(/note/, { timeout: 9000 });
  // la fiche du coup : on touche la carte, le long du trou, jusqu'à l'ouvrir
  let ouverte = false;
  for (let y = 110; y < 620 && !ouverte; y += 15) for (const x of [196, 176, 216]) { await page.mouse.click(x, y); if (await page.locator('#shotBar').isVisible()) { ouverte = true; break; } }
  expect(ouverte, 'la fiche du coup s\'ouvre').toBe(true);
  await creme(page.locator('#shotX'), 'fiche du coup, le rond qui ferme');
  for (const id of ['shotMove', 'shotDel']) expect((await allure(page.locator(`#${id}`))).fond, `fiche du coup, #${id} : crème`).toBe(CREME);
  const ecart = await page.evaluate(() => Math.round(document.getElementById('shotDel').getBoundingClientRect().left - document.getElementById('shotMove').getBoundingClientRect().right));
  expect(ecart, '« Déplacer » et « Supprimer » : 10 points entre eux, comme avant').toBe(10);
  const club = await allure(page.locator('#shotClubs .g button:not(.on)').first());
  expect(club.fond, 'un club : crème').toBe(CREME); expect(club.bord, 'sans ombre, comme avant').toBe('none');
  await page.locator('#shotX').click();
  await menuPartie(page, 'pen');
  await creme(page.locator('#penX'), 'pénalité, le rond qui ferme');
  for (const id of ['penOB', 'penHZ']) expect((await allure(page.locator(`#${id}`))).fond, `pénalité, #${id} : crème`).toBe(CREME);
  sansErreur(journal);
});

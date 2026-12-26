// Premier lancement et accueil : ce que voit un golfeur en ouvrant Tee Line.
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, CHEMIN, rapide, catalogue, ville, sansAccent, distanceVraie } from '../outils/aide.mjs';

test.use(rapide);

// Le catalogue de l'app (voir outils/aide.mjs) : le nombre de parcours et de régions change souvent, les tests le suivent.
const C = catalogue(), IDS = Object.keys(C), NB = IDS.length;
const paysDe = i => C[i].pays || (C[i].zone === 'Île Maurice' ? 'Île Maurice' : 'France');
const PAYS = [...new Set(IDS.map(paysDe))];
const km = (ici, i) => distanceVraie(ici, { latitude: C[i].ll[0], longitude: C[i].ll[1] }) / 1000;
// Ce que la recherche doit trouver : chaque mot tapé est dans le nom du parcours ou du golf, la ville, le département, la région ou le pays
// (accents, majuscules, tirets et apostrophes ignorés, dans n'importe quel ordre)
const plat = t => sansAccent(t).replace(/[-'’.]/g, ' ');
const attendus = q => IDS.filter(i => { const t = plat([C[i].short, C[i].name, C[i].full.split(' · ')[0], ville(C[i]), C[i].zone, C[i].region || '', paysDe(i)].join(' ')); return plat(q).trim().split(/ +/).every(m => t.includes(m)); }).sort();
const affiches = async page => (await page.locator('#pickAll .hRow[data-g]').evaluateAll(n => n.map(e => e.dataset.g))).sort();
// un mot de l'accueil « La ligne » : Les parcours, Découvrir, Espace membre (une fois connecté), Reprendre (pendant une partie)
const mot = (page, nom) => page.locator('#pickList').getByRole('button', { name: nom, exact: true });
async function ouvrirListe(page) {
  await ouvrirAccueil(page);
  await mot(page, 'Parcours').click();
  await expect(page.getByRole('searchbox', { name: 'Chercher un parcours' })).toBeVisible();
}

test('l\'accueil s\'ouvre sans erreur, en texte, sans charger de carte', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  const lignes = page.locator('#pickList .hL');
  expect(await lignes.evaluateAll(n => n.map(e => e.getAttribute('aria-label'))), 'deux mots sur la ligne, sans compte et sans partie').toEqual(['Parcours', 'Découvrir']);
  await page.waitForTimeout(1500);
  const cartes = journal.requetes.filter(u => /data(-\w+)?\.json|lidar\//.test(u));
  expect(cartes, 'aucune donnée de parcours avant le choix').toEqual([]);
  sansErreur(journal);
});

test('une seule écriture, celle des boutons ; seul le nom « tee line » garde la sienne (lot 158)', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(() => ({
    charges: [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} ${f.weight}`).join(' | '),
    titre: getComputedStyle(document.querySelector('#pickList .hL b')).fontFamily, bouton: getComputedStyle(document.documentElement).getPropertyValue('--sf').trim(),
  }));
  const nu = f => f.replace(/["'\s]/g, '');
  expect(r.charges).toMatch(/IBM Plex Mono/);
  expect(r.charges, 'les anciennes écritures ne sont plus chargées').not.toMatch(/Condensed|Newsreader/);
  expect(nu(r.titre)).toBe(nu(r.bouton));
  sansErreur(journal);
});

test('aucune trace du jeu à plusieurs (accueil, parcours, menu de partie, compte)', async ({ page, journal }) => {
  const INTERDIT = /plusieurs|rejoindre|multijoueur|salon|qr ?code|code de (la )?partie|inviter un joueur/i;
  await page.goto(`${CHEMIN}?j=1234`); // ancien lien d'invitation : ne doit rien ouvrir
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(INTERDIT);
  await page.locator('#pick .acctBtn').first().click(); // le carré en haut à droite : Réglages
  await expect(page.locator('#acc')).toBeVisible();
  expect(await page.locator('#acc').innerText()).not.toMatch(INTERDIT);
  await page.locator('#accX').click();
  await mot(page, 'Découvrir').click();
  await expect(page.locator('#pickDec')).toBeVisible();
  expect(await page.locator('#pickDec').evaluate(n => n.textContent), 'tous les sujets de Découvrir, même repliés').not.toMatch(INTERDIT);
  await ouvrirParcours(page, 'phare');
  expect(await page.locator('body').innerText()).not.toMatch(INTERDIT);
  await page.locator('#start').click();
  await page.waitForFunction(() => document.body?.classList.contains('game'));
  await page.locator('#bOpt').click();
  const menu = await page.locator('#gMenu').evaluate(n => [...n.querySelectorAll('button')].map(b => b.getAttribute('aria-label')).join(' | '));
  expect(menu).not.toMatch(INTERDIT);
  sansErreur(journal);
});

test('iPhone réglé en mode sombre : l\'app reste sur papier clair (pas de mode sombre)', async ({ page, journal }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await ouvrirAccueil(page);
  const c = await page.evaluate(() => {
    const fond = getComputedStyle(document.querySelector('#pick')).backgroundColor || getComputedStyle(document.body).backgroundColor;
    const texte = getComputedStyle(document.querySelector('#pickList .hL b') || document.body).color;
    return { fond, texte, meta: document.querySelector('meta[name="color-scheme"]')?.content || '', theme: document.querySelector('meta[name="theme-color"]')?.content || '' };
  });
  const lum = s => { const [r, g, b] = s.match(/\d+(\.\d+)?/g).map(Number); return (r + g + b) / 3; };
  expect(lum(c.fond), `fond ${c.fond}`).toBeGreaterThan(200);
  expect(lum(c.texte), `texte ${c.texte}`).toBeLessThan(90);
  sansErreur(journal);
});

test('liste des parcours : les trois plus proches d\'abord, puis une ligne par pays, ses régions, ses golfs', async ({ page, journal }) => {
  const ici = test.info().project.use.geolocation;
  await ouvrirListe(page);
  // « Près de toi » : les trois parcours les plus proches, dans l'ordre, avec leur distance en kilomètres
  const proches = IDS.slice().sort((a, b) => km(ici, a) - km(ici, b)).slice(0, 3);
  const lignes = page.locator('#pickAll .hRow[data-g]');
  await expect(lignes).toHaveCount(3);
  expect(await lignes.evaluateAll(n => n.map(e => e.dataset.g)), 'les trois plus proches, dans l\'ordre').toEqual(proches);
  for (let k = 0; k < 3; k++) {
    const lu = +(await lignes.nth(k).locator('.hC').innerText()).replace(',', '.'), vrai = km(ici, proches[k]);
    expect(Math.abs(lu - vrai), `${C[proches[k]].short} : ${lu} km affichés, ${vrai.toFixed(2)} km en vrai`).toBeLessThanOrEqual(lu < 10 ? 0.11 : 1);
  }
  // « Tous » : une ligne par pays, avec son nombre de parcours ; le pays du joueur en premier
  const pays = page.locator('#pickAll .hRow.hPy');
  await expect(pays).toHaveCount(PAYS.length);
  await expect(pays.first()).toHaveAttribute('data-rg', 'p:' + paysDe(proches[0]));
  for (const n of PAYS) await expect(page.locator(`#pickAll .hRow.hPy[data-rg="p:${n}"]`)).toHaveAttribute('aria-label', `${n}, ${IDS.filter(i => paysDe(i) === n).length} parcours`);
  await expect(page.locator('#pickAll .hFoot')).toContainText(`${NB} PARCOURS`);
  // un pays s'ouvre sur ses régions, une région sur ses golfs : on déplie toute la France et on y retrouve chaque parcours, une seule fois
  const france = page.locator('#pickAll .hRow.hPy[data-rg="p:France"]');
  await france.click();
  await expect(france).toHaveAttribute('aria-expanded', 'true');
  const regions = await page.locator('#pickAll .hRow.hRe').evaluateAll(n => n.map(e => [e.dataset.rg, +e.querySelector('.hC').textContent]));
  expect(regions.reduce((a, [, n]) => a + n, 0), 'les régions se partagent tous les parcours du pays').toBe(IDS.filter(i => paysDe(i) === 'France').length);
  for (const [rg] of regions) await page.locator(`#pickAll .hRow.hRe[data-rg="${rg}"]`).click();
  const golfs = page.locator('#pickAll .hRow.hGf[aria-expanded="false"]');
  while (await golfs.count()) await golfs.first().click(); // un golf à plusieurs parcours s'ouvre sur place
  const vus = (await lignes.evaluateAll(n => n.map(e => e.dataset.g))).slice(3).sort();
  expect(vus).toEqual(IDS.filter(i => paysDe(i) === 'France').sort());
  // toucher le pays à nouveau le referme
  await france.click();
  await expect(france).toHaveAttribute('aria-expanded', 'false');
  await expect(lignes).toHaveCount(3);
  sansErreur(journal);
});

test('liste des parcours : recherche par nom, ville ou région, accents et majuscules ignorés', async ({ page, journal }) => {
  await ouvrirListe(page);
  const champ = page.getByRole('searchbox', { name: 'Chercher un parcours' });
  // repères fixes : ils ne dépendent pas du calcul ci-dessus
  expect(attendus('anglet')).toEqual(expect.arrayContaining(['chiberta', 'imperatrice']));
  expect(attendus('IMPERATRICE')).toEqual(['imperatrice']);
  expect(attendus('souraide')).toEqual(['souraide']);
  for (const q of ['anglet', 'IMPERATRICE', 'biarritz', 'souraide', 'landes', 'ile maurice', 'hossegor']) {
    await champ.fill(q);
    await expect.poll(() => affiches(page), { message: `recherche « ${q} »` }).toEqual(attendus(q));
    expect(attendus(q).length, `« ${q} » doit trouver au moins un parcours`).toBeGreaterThan(0);
    await expect(page.locator('#pickAll .hFoot')).toContainText(`${attendus(q).length} SUR ${NB}`);
    await expect(page.locator('#pickAll .hRow.hRg'), 'pas de ligne de région pendant une recherche').toHaveCount(0);
  }
  await champ.fill('zzz');
  await expect(page.locator('#pickAll .hRow[data-g]')).toHaveCount(0);
  await expect(page.locator('#pickAll')).toContainText('Aucun parcours');
  await expect(page.locator('#pickAll .hAsk')).toHaveText('Demander ce parcours');
  // texte effacé : la liste complète revient ; puis on choisit un parcours trouvé par la recherche
  await champ.fill('');
  await expect(page.locator('#pickAll .hRow.hPy')).toHaveCount(PAYS.length);
  await champ.fill('chiberta');
  await page.locator('#pickAll .hRow[data-g="chiberta"]').click();
  await page.waitForFunction(() => document.body?.classList.contains('menu'), null, { timeout: 60_000 });
  await expect(page.locator('#mName')).toContainText(/Chiberta/i);
  sansErreur(journal);
});

test('recherche : le nom du club et les mots sans trait d\'union trouvent aussi le parcours', async ({ page }) => {
  // Ce qu'un golfeur tape naturellement → le parcours attendu
  const NATUREL = [['golf national', 'albatros'], ['golf du medoc', 'medocchateaux'], ['golf de saint-cloud', 'saintcloudvert'], ['saint cloud', 'saintcloudvert'],
    ['vieille toulouse', 'vieilletoulouse'], ['golf du touquet', 'touquetmer'], ['golf de bondues', 'bonduestj'], // P-22, corrigé le 22 décembre
    ['st cloud', 'saintcloudvert'], ['cloud saint', 'saintcloudvert'], ["l'imperatrice", 'imperatrice'], ['l’impératrice', 'imperatrice'], ['paris', 'saintcloudvert'], ['phare biarritz', 'phare']].filter(([, id]) => C[id]);
  test.skip(!NATUREL.length, 'aucun de ces parcours dans cette copie de l\'app');
  await ouvrirListe(page);
  const champ = page.getByRole('searchbox', { name: 'Chercher un parcours' });
  const rates = [];
  for (const [q, id] of NATUREL) {
    await champ.fill(q);
    await page.waitForTimeout(150);
    if (!(await affiches(page)).includes(id)) rates.push(`« ${q} » ne trouve pas ${C[id].short}`);
  }
  expect(rates, 'recherches naturelles sans résultat').toEqual([]);
  // les mots trouvés sont surlignés à leur place, sans abîmer le nom
  await champ.fill('cloud st');
  const nom = page.locator('#pickAll .hRow[data-g="saintcloudvert"] b');
  await expect(nom).toHaveText(C.saintcloudvert.short);
  await expect(nom.locator('mark')).toHaveText('Cloud');
});

test('sans position, la liste ne montre pas « Près de toi » : seulement les pays', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], geolocation: undefined, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, r => r.abort());
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  try {
    await ouvrirListe(page);
    await expect(page.locator('#pickAll .hRow.hPy')).toHaveCount(PAYS.length);
    await expect(page.locator('#pickAll .hRow[data-g]')).toHaveCount(0);
    await expect(page.locator('#pickAll')).not.toContainText('PRÈS DE TOI');
    expect(erreurs).toEqual([]);
  } finally { await ctx.close(); }
});

test('premier lancement : « Découvrir » explique l\'app, sujet par sujet (à la place du carton de bienvenue, P-12)', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  await mot(page, 'Découvrir').click();
  const page2 = page.locator('#pickDec'), chapitres = page2.locator('.dC');
  await expect(chapitres).toHaveCount(3);
  for (let k = 0; k < 3; k++) {
    await chapitres.nth(k).click();
    await expect(chapitres.nth(k)).toHaveAttribute('aria-expanded', 'true');
    const sujets = page2.locator(`#dC${k} .dU`);
    expect(await sujets.count(), `chapitre ${k + 1} : au moins un sujet`).toBeGreaterThan(0);
    await sujets.first().click();
    await expect(sujets.first()).toHaveAttribute('aria-expanded', 'true');
    await expect(page2.locator('.dU[aria-expanded="true"]'), 'un seul sujet ouvert à la fois').toHaveCount(1);
  }
  sansErreur(journal);
});

test('« Précédent » du téléphone ferme la liste ou Découvrir et ramène à l\'accueil ; « Suivant » les rouvre (P-11)', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  for (const [nom, id] of [['Parcours', '#pickAll'], ['Découvrir', '#pickDec']]) {
    await mot(page, nom).click();
    await expect(page.locator(id)).toBeVisible();
    await page.goBack();
    await expect(page.locator(id), `${nom} : fermée par Précédent`).toBeHidden({ timeout: 5000 });
    await expect(mot(page, nom)).toBeVisible();
    await page.waitForTimeout(700); // l'app range sa pile d'écrans
    await page.goForward();
    await expect(page.locator(id), `${nom} : rouverte par Suivant`).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(700);
    await page.locator(`${id} .hTi`).click({ force: true }); await page.waitForTimeout(700); // lot 162 : le titre n'est plus un bouton, le toucher ne ferme rien
    await expect(page.locator(id), `${nom} : le titre touché, la page reste`).toBeVisible();
    await page.locator(`${id} .filF`).click(); // le rond retour : comme Précédent
    await expect(page.locator(id)).toBeHidden();
    await page.waitForTimeout(900);
  }
  sansErreur(journal);
});

test('un parcours choisi dans la liste : la flèche ramène à la liste, telle qu\'on l\'avait laissée', async ({ page, journal }) => {
  await ouvrirListe(page);
  await page.locator('#pickAll .hRow.hPy[data-rg="p:France"]').click();
  await page.locator('#pickAll .hRow.hRe').first().click();
  const ouverts = () => page.locator('#pickAll .hRow[aria-expanded="true"]').evaluateAll(n => n.map(e => e.dataset.rg)), avant = await ouverts();
  expect(avant).toHaveLength(2);
  const y = await page.evaluate(() => { const k = document.getElementById('pick'); k.scrollTop = 300; return k.scrollTop; });
  await page.locator('#pickAll .hRow[data-g]').nth(3).click();
  await page.waitForFunction(() => document.body?.classList.contains('menu') && document.getElementById('pick').hidden, null, { timeout: 60_000 });
  await page.waitForTimeout(600);
  await page.locator('#chg').click();
  await expect(page.locator('#pickAll')).toBeVisible({ timeout: 20_000 });
  expect(await ouverts(), 'mêmes pays et région ouverts').toEqual(avant);
  expect(await page.evaluate(() => document.getElementById('pick').scrollTop), 'même hauteur').toBe(y);
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page.locator('#pickAll')).toBeHidden({ timeout: 5000 });
  await expect(mot(page, 'Parcours')).toBeVisible();
  sansErreur(journal);
});

// Lot 129 : « Saint » et « St » se valent dans les deux sens ; ø et æ se tapent o et ae
test('recherche : Saint / St, et les lettres nordiques tapées sur un clavier français', async ({ page, journal }) => {
  await ouvrirAccueil(page); await page.locator('#pickList [data-act="all"]').click();
  const champ = page.locator('#pickAll input');
  for (const [mots, id] of [['saint andrews', 'standrewsold'], ['st andrews', 'standrewsold'], ['saint leon', 'stleonrot'], ['st nom', 'saintnombleu'], ['kobenhavn', 'kobenhavn'], ['farso', 'himmerland'], ['baerum', 'baerum'], ['Bærum', 'baerum']]) {
    await champ.fill(mots); await expect(page.locator(`#pickAll [data-g="${id}"]`), mots).toBeVisible(); }
  await champ.fill('andrews zzz'); await expect(page.locator('#pickAll .hNone')).toBeVisible();
  sansErreur(journal);
});

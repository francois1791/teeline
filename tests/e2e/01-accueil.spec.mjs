// Premier lancement et accueil : ce que voit un golfeur en ouvrant Tee Line.
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, CHEMIN, rapide, catalogue, ville, sansAccent, distanceVraie } from '../outils/aide.mjs';

test.use(rapide);

// Le catalogue de l'app (voir outils/aide.mjs) : le nombre de parcours et de régions change souvent, les tests le suivent.
const C = catalogue(), IDS = Object.keys(C), NB = IDS.length;
const ZONES = [...new Set(IDS.map(i => C[i].zone))];
const km = (ici, i) => distanceVraie(ici, { latitude: C[i].ll[0], longitude: C[i].ll[1] }) / 1000;
// Ce que la recherche doit trouver : le texte tapé est dans le nom court, le nom, la ville ou la région (accents et majuscules ignorés)
const attendus = q => IDS.filter(i => sansAccent([C[i].short, C[i].name, ville(C[i]), C[i].zone].join(' ')).includes(sansAccent(q))).sort();
const affiches = async page => (await page.locator('#pickAll .hRow[data-g]').evaluateAll(n => n.map(e => e.dataset.g))).sort();
async function ouvrirListe(page) {
  await ouvrirAccueil(page);
  await expect(page.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Tu es ici/); // la position (GPS simulé au Phare) est connue
  await page.locator('#pickList .hL').nth(2).click();
  await expect(page.getByRole('searchbox', { name: 'Chercher un parcours' })).toBeVisible();
}

test('l\'accueil s\'ouvre sans erreur, en texte, sans charger de carte', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  const lignes = page.locator('#pickList .hL');
  await expect(lignes).toHaveCount(3);
  await expect(lignes.nth(0)).toHaveAttribute('aria-label', /Tu es ici : Le Phare/); // GPS simulé au club-house du Phare
  await expect(lignes.nth(1)).toHaveAttribute('aria-label', /Ton jeu/);
  await expect(lignes.nth(2)).toHaveAttribute('aria-label', new RegExp(`Parcours : les ${NB} parcours`));
  await page.waitForTimeout(1500);
  const cartes = journal.requetes.filter(u => /data(-\w+)?\.json|lidar\//.test(u));
  expect(cartes, 'aucune donnée de parcours avant le choix').toEqual([]);
  sansErreur(journal);
});

test('les polices IBM Plex sont chargées et utilisées', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(() => ({
    mono: document.fonts.check('500 14px "IBM Plex Mono"'),
    sans: document.fonts.check('600 14px "IBM Plex Sans Condensed"'),
    charges: [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} ${f.weight}`),
    titre: getComputedStyle(document.querySelector('#pickList .hL b')).fontFamily,
  }));
  expect(r.charges.join(' | ')).toMatch(/IBM Plex Mono/);
  expect(r.charges.join(' | ')).toMatch(/IBM Plex Sans Condensed/);
  expect(r.titre).toMatch(/IBM Plex/);
  sansErreur(journal);
});

test('aucune trace du jeu à plusieurs (accueil, parcours, menu de partie, compte)', async ({ page, journal }) => {
  const INTERDIT = /plusieurs|rejoindre|multijoueur|salon|qr ?code|code de (la )?partie|inviter un joueur/i;
  await page.goto(`${CHEMIN}?j=1234`); // ancien lien d'invitation : ne doit rien ouvrir
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(INTERDIT);
  await page.locator('#pickList .hL').nth(1).click(); // Ton jeu → espace membre
  await expect(page.locator('#acc')).toBeVisible();
  expect(await page.locator('#acc').innerText()).not.toMatch(INTERDIT);
  await ouvrirParcours(page, 'phare');
  expect(await page.locator('body').innerText()).not.toMatch(INTERDIT);
  await page.locator('#start').click();
  await page.waitForFunction(() => document.body.className === 'game');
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
    const texte = getComputedStyle(document.querySelector('#pickList .hL.der b') || document.body).color;
    return { fond, texte, meta: document.querySelector('meta[name="color-scheme"]')?.content || '', theme: document.querySelector('meta[name="theme-color"]')?.content || '' };
  });
  const lum = s => { const [r, g, b] = s.match(/\d+(\.\d+)?/g).map(Number); return (r + g + b) / 3; };
  expect(lum(c.fond), `fond ${c.fond}`).toBeGreaterThan(200);
  expect(lum(c.texte), `texte ${c.texte}`).toBeLessThan(90);
  sansErreur(journal);
});

test('liste des parcours : les trois plus proches d\'abord, puis une ligne par région', async ({ page, journal }) => {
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
  // « Tous » : une ligne par région, avec son nombre de parcours ; la région du joueur en premier
  const regions = page.locator('#pickAll .hRow.hRg');
  await expect(regions).toHaveCount(ZONES.length);
  await expect(regions.first()).toHaveAttribute('data-rg', C[proches[0]].zone);
  for (const z of ZONES) await expect(page.locator(`#pickAll .hRow.hRg[data-rg="${z}"]`)).toHaveAttribute('aria-label', `${z}, ${IDS.filter(i => C[i].zone === z).length} parcours`);
  const pied = page.locator('#pickAll .hFoot');
  await expect(pied).toContainText(`${NB} PARCOURS`);
  await expect(pied).toContainText(`${ZONES.length} RÉGIONS`);
  // toucher une région montre ses parcours ; la toucher à nouveau la referme
  const z = ZONES.filter(n => !proches.some(i => C[i].zone === n)).sort((a, b) => IDS.filter(i => C[i].zone === b).length - IDS.filter(i => C[i].zone === a).length)[0];
  const dans = IDS.filter(i => C[i].zone === z);
  const ligne = page.locator(`#pickAll .hRow.hRg[data-rg="${z}"]`);
  await ligne.click();
  await expect(ligne).toHaveAttribute('aria-expanded', 'true');
  await expect(lignes).toHaveCount(3 + dans.length);
  expect(await affiches(page)).toEqual([...proches, ...dans].sort());
  await ligne.click();
  await expect(ligne).toHaveAttribute('aria-expanded', 'false');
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
  await expect(page.locator('#pickAll .hFoot')).toContainText(`0 SUR ${NB}`);
  // texte effacé : la liste complète revient ; puis on choisit un parcours trouvé par la recherche
  await champ.fill('');
  await expect(page.locator('#pickAll .hRow.hRg')).toHaveCount(ZONES.length);
  await champ.fill('chiberta');
  await page.locator('#pickAll .hRow[data-g="chiberta"]').click();
  await page.waitForFunction(() => document.body.className === 'menu', null, { timeout: 60_000 });
  await expect(page.locator('#mName')).toContainText(/Chiberta/i);
  sansErreur(journal);
});

test('recherche : le nom du club et les mots sans trait d\'union trouvent aussi le parcours', async ({ page }) => {
  // Ce qu'un golfeur tape naturellement → le parcours attendu
  const NATUREL = [['golf national', 'albatros'], ['golf du medoc', 'medocchateaux'], ['golf de saint-cloud', 'saintcloudvert'], ['saint cloud', 'saintcloudvert'],
    ['vieille toulouse', 'vieilletoulouse'], ['golf du touquet', 'touquetmer'], ['golf de bondues', 'bonduestj']].filter(([, id]) => C[id]);
  test.skip(!NATUREL.length, 'aucun de ces parcours dans cette copie de l\'app');
  test.fail(true, 'Rapport P-22 : la recherche ne regarde pas le nom du club (« Le Golf National », « Golf du Médoc »…) et un trait d\'union manquant suffit à ne rien trouver.');
  await ouvrirListe(page);
  const champ = page.getByRole('searchbox', { name: 'Chercher un parcours' });
  const rates = [];
  for (const [q, id] of NATUREL) {
    await champ.fill(q);
    await page.waitForTimeout(150);
    if (!(await affiches(page)).includes(id)) rates.push(`« ${q} » ne trouve pas ${C[id].short}`);
  }
  expect(rates, 'recherches naturelles sans résultat').toEqual([]);
});

test('sans position, la liste ne montre pas « Près de toi » : seulement les régions', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], geolocation: undefined, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, r => r.abort());
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  try {
    await page.goto(CHEMIN);
    await expect(page.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Jouer/);
    await page.locator('#pickList .hL').nth(2).click();
    await expect(page.locator('#pickAll .hRow.hRg')).toHaveCount(ZONES.length);
    await expect(page.locator('#pickAll .hRow[data-g]')).toHaveCount(0);
    await expect(page.locator('#pickAll')).not.toContainText('PRÈS DE TOI');
    expect(erreurs).toEqual([]);
  } finally { await ctx.close(); }
});

test('sans autorisation de position : l\'accueil propose de choisir le parcours', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], geolocation: undefined, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, r => r.abort());
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(CHEMIN);
  await expect(page.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Jouer/);
  expect(erreurs).toEqual([]);
  await ctx.close();
});

// --- Ce que le cahier des charges prévoit et que le code ne contient pas (encore) ---

test('premier lancement : un carton de bienvenue propose « visite guidée » ou « plus tard »', async ({ page }) => {
  test.fail(true, 'Rapport P-12 : aucun carton de bienvenue dans le code actuel (main du 19/12).');
  await ouvrirAccueil(page);
  await expect(page.getByText(/visite guidée/i)).toBeVisible({ timeout: 4000 });
  await expect(page.getByText(/plus tard/i)).toBeVisible();
});

test('le bouton « retour » du navigateur, depuis la liste des parcours, ramène à l\'accueil', async ({ page }) => {
  test.fail(true, 'Rapport P-11 : la liste ne s\'inscrit pas dans l\'historique ; « retour » quitte Tee Line.');
  await ouvrirAccueil(page);
  await page.locator('#pickList .hL').nth(2).click();
  await expect(page.locator('#pickAll .hRow').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('#pickList .hL').first()).toBeVisible({ timeout: 5000 });
});

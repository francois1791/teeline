// Lot 154 (25 décembre) : les sept idées de l'œil neuf, choisies par francois sur planches.
// (Adapté au lot 159 : le tableau de score remplace « N coups » et « au drapeau » en partie.)
// La bienvenue dit « golf », le nombre de coups du trou reste écrit, le mot du geste près du drapeau, le rond « Annuler » qui laisse la piste libre,
// « Reprendre plus tard », l'étoile de l'écran de départ, le sac de 14 clubs.
import { test, expect, rapide, CHEMIN, versLatLon, marche, drapeau, gps, menuPartie, glisser, pointPanneau, ouvrirParcours, demarrerPartie, etatPartie, sansBulleAuto, sansErreur } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
const P = marche('phare', 1, 9), PIN = drapeau('phare', 1);
const aller = (page, p) => gps(page, versLatLon('phare', p));
// le texte d'un élément du panneau, vide s'il n'est pas affiché
const lu = (page, id) => page.locator(id).evaluate(e => e.checkVisibility() && e.getBoundingClientRect().width ? e.textContent.trim() : '');
const coups = async page => (await etatPartie(page, 'phare')).shots[1] || [];
// lot 159 : le tableau de score a pris la place de « N coups » et de « au drapeau ». Sa case noire est le coup à jouer ; vide si le tableau n'est pas affiché
const noire = page => page.locator('#remB').evaluate(e => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width ? e.querySelector('.r1 i.c')?.textContent || '' : '');

test.describe('premier lancement', () => {
  for (const [loc, l1, l2] of [['fr-FR', 'Ton golf,', 'trou par trou.'], ['en-GB', 'Your golf,', 'hole by hole.'], ['de-DE', 'Dein Golf,', 'Loch für Loch.'], ['es-ES', 'Tu golf,', 'hoyo a hoyo.'], ['it-IT', 'Il tuo golf,', 'buca per buca.']])
    for (const [l, h] of [[320, 568], [393, 852]]) test.describe(`${loc} ${l}`, () => {
      test.use({ storageState: { cookies: [], origins: [] }, locale: loc, viewport: { width: l, height: h } });
      test('la bienvenue dit « golf », sur deux lignes entières', async ({ page, journal }) => {
        await page.goto(CHEMIN); await expect(page.locator('#acc.bv')).toBeVisible(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
        const L = await page.locator('#accTl span i').evaluateAll(l => l.map(i => { const r = i.getBoundingClientRect(), p = i.parentElement.getBoundingClientRect(); return { t: i.textContent, lignes: Math.round(r.height / parseFloat(getComputedStyle(i).lineHeight)), dedans: r.left >= p.left - 1 && r.right <= Math.min(p.right, innerWidth) + 1 }; }));
        expect(L.map(x => x.t)).toEqual([l1, l2]);
        for (const x of L) { expect.soft(x.lignes, `« ${x.t} » tient sur une ligne`).toBe(1); expect.soft(x.dedans, `« ${x.t} » ne sort pas de l'écran`).toBe(true); }
        sansErreur(journal);
      });
    });
});

for (const [l, h] of [[320, 568], [393, 852]]) test.describe(`en partie, ${l} × ${h}`, () => {
  test.use({ viewport: { width: l, height: h } });
  test('le nombre de coups du trou reste écrit ; le rond « Annuler » laisse la piste libre', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
    await aller(page, P[0]); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/); // le banc démarre au club-house, hors du trou : le joueur va d'abord au départ
    expect(await noire(page), 'avant le premier coup, la case 1 du tableau est noire (lot 159 : le tableau de score a pris la place de « au drapeau »)').toBe('1');
    await aller(page, P[3]); await glisser(page, 340); await page.waitForTimeout(600);
    await expect(page.locator('#gBot')).toHaveClass(/\bnote\b/); expect(await lu(page, '#remN')).toBe('1er coup noté'); expect(await lu(page, '#remS')).toBe('');
    const u = page.locator('#undoB'), b = await u.boundingBox(), n = await page.locator('#remN').boundingBox(), v = await page.locator('#remV').boundingBox();
    expect([Math.round(b.width), Math.round(b.height)], 'un rond de 48 points').toEqual([48, 48]); expect(await u.evaluate(e => getComputedStyle(e).borderRadius)).toBe('50%');
    await expect(u).toHaveAccessibleName('Annuler'); expect(b.x + b.width, 'le rond reste dans l\'écran').toBeLessThanOrEqual(l);
    // « coup noté » ne passe ni sur la distance ni sur le rond : à côté sur un grand écran, au-dessus sur un petit
    expect.soft(n.x, 'après la distance').toBeGreaterThanOrEqual(v.x + v.width - 1); expect.soft(n.x + n.width <= b.x + 1 || n.y + n.height <= b.y + 1, '« coup noté » ne touche pas le rond').toBe(true);
    expect.soft(await page.locator('#remN').evaluate(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))), '« coup noté » sur une ligne').toBe(1);
    // la piste est libre : le coup suivant se glisse pendant que « Annuler » est encore là
    await expect(page.locator('#ball')).toBeVisible(); await aller(page, P[5]); await page.waitForTimeout(700); await glisser(page, 340); await page.waitForTimeout(600);
    expect(await lu(page, '#remN')).toBe('2e coup noté'); expect(await coups(page), 'deux coups en moins de cinq secondes').toHaveLength(2);
    await u.click(); await page.waitForTimeout(500);
    expect(await coups(page), '« Annuler » retire le dernier').toHaveLength(1); await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/); await expect(u).toBeHidden();
    expect(await noire(page), 'un coup joué : la case 2 est noire').toBe('2'); expect(await lu(page, '#remS')).toBe('');
    // cinq secondes sans y toucher : le rond s'en va seul, le coup reste
    await glisser(page, 340); await page.waitForTimeout(600); await expect(u).toBeVisible(); await expect(u).toBeHidden({ timeout: 7000 });
    expect(await coups(page)).toHaveLength(2); expect(await noire(page), 'deux coups joués : la case 3 est noire').toBe('3');
    const c = await page.locator('#remB').boundingBox(); expect(c.x + c.width, 'le tableau reste dans l\'écran').toBeLessThanOrEqual(l);
    sansErreur(journal);
  });

  test('près du drapeau : pendant que le bouton glisse, le mot du geste s\'écrit à côté de la distance', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
    await aller(page, P[0]); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/);
    await aller(page, P[4]); await glisser(page, 340);
    await expect(page.locator('#gBot')).toHaveClass(/\bnote\b/); await expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: 9000 }); // « coup noté » s'affiche, puis s'en va : le rond « Annuler » n'est pas encore là tout de suite après le geste
    await aller(page, [PIN[0] + 4, PIN[1] + 4]); await expect(page.locator('#gBot')).toHaveClass(/\bpres\b/); await page.waitForTimeout(500);
    expect(await lu(page, '#remG')).toBe(''); expect(await noire(page)).toBe('2');
    const [x, y] = await pointPanneau(page); await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x - 50, y, { steps: 5 }); await page.waitForTimeout(150);
    expect(await lu(page, '#remG')).toBe('dans le trou'); expect(await page.locator('#remG').evaluate(e => getComputedStyle(e).color), 'en vert').toBe('rgb(63, 107, 58)');
    expect(await noire(page), 'le mot prend la place du tableau').toBe(''); expect(await lu(page, '#remC')).toBe('');
    await page.mouse.move(x + 50, y, { steps: 8 }); await page.waitForTimeout(150);
    expect(await lu(page, '#remG')).toBe('encore un coup'); expect(await page.locator('#remG').evaluate(e => getComputedStyle(e).color), 'à l\'encre').toBe('rgb(43, 42, 38)');
    expect(await page.locator('#ball').evaluate(e => e.innerText.replace(/[\d\s+]/g, '')), 'aucun mot dans le bouton').toBe(''); // innerText : ce qui se lit à l'écran (« Glisser pour marquer » reste dans la page, caché)
    await page.mouse.move(x, y, { steps: 5 }); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(500);
    expect(await lu(page, '#remG'), 'bouton revenu au milieu : le mot s\'efface').toBe(''); expect(await noire(page), 'le tableau revient').toBe('2'); expect(await coups(page), 'rien n\'est noté').toHaveLength(1);
    sansErreur(journal);
  });

  test('sortie de partie : « Reprendre plus tard » ramène à l\'accueil, la partie y attend', async ({ page, journal }) => {
    await ouvrirParcours(page, 'phare'); await demarrerPartie(page); await aller(page, P[3]); await glisser(page, 340); await page.waitForTimeout(500);
    await menuPartie(page, 'exit'); const m = page.locator('#sxMenu'); await expect(m).toHaveText('Reprendre plus tard');
    expect.soft(await m.locator('span').evaluate(e => e.scrollWidth <= e.parentElement.clientWidth), 'le mot tient dans le bouton').toBe(true);
    await m.click(); await expect(page.locator('#pickList .hRp')).toBeVisible({ timeout: 15000 }); await expect(page.locator('#pickList .hRp')).toContainText('Reprendre');
    expect(await coups(page), 'la partie est gardée').toHaveLength(1);
    sansErreur(journal);
  });
});

test.describe('écran de départ', () => {
  const nom = page => page.locator('#mName').evaluate(h => { // un mot coupé en son milieu ? un nom qui ne tient pas ?
    const t = h.firstChild, s = h.textContent, coupes = []; let i = 0;
    for (const m of s.split(/\s+/).flatMap(x => x.split(/(?<=-)/))) { const a = s.indexOf(m, i); i = a + m.length; const r = document.createRange(); r.setStart(t, a); r.setEnd(t, i); if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1) coupes.push(m); }
    return { coupes, tronque: h.scrollHeight > h.clientHeight + 1 || h.scrollWidth > h.clientWidth + 1, casse: h.classList.contains('casse') };
  });
  test('l\'étoile garde le parcours en favori, la liste le montre, un second toucher le retire', async ({ page, journal }) => {
    await page.setViewportSize({ width: 393, height: 852 }); await ouvrirParcours(page, 'chiberta');
    const f = page.locator('#mFav'), favoris = () => page.evaluate(() => JSON.parse(localStorage.getItem('tee.favoris') || '[]')), plein = () => f.locator('svg').getAttribute('fill');
    await expect(f).toBeVisible(); await expect(f).toHaveAccessibleName('Ajouter aux favoris'); expect(await plein()).toBe('none');
    const b = await f.boundingBox(), s = await page.locator('#mSty').boundingBox();
    expect([Math.round(b.width), Math.round(b.height)], 'un rond comme ses deux voisins').toEqual([Math.round(s.width), Math.round(s.height)]); expect(b.x + b.width).toBeLessThanOrEqual(s.x);
    await f.click(); await expect(f).toHaveAccessibleName('Retirer des favoris'); expect(await plein()).not.toBe('none'); expect(await favoris()).toEqual(['chiberta']);
    await page.reload(); await expect(f).toHaveAccessibleName('Retirer des favoris');
    await page.goto(CHEMIN); await page.locator('#pickList [data-act="all"]').click(); await expect(page.locator('#pickAll')).toContainText(/Favoris/i);
    await ouvrirParcours(page, 'chiberta'); await f.click(); await expect(f).toHaveAccessibleName('Ajouter aux favoris'); expect(await favoris()).toEqual([]);
    await page.goto(CHEMIN); await page.locator('#pickList [data-act="all"]').click(); await expect(page.locator('#pickAll .hTi')).toBeVisible(); await expect(page.locator('#pickAll')).not.toContainText(/Favoris/i);
    sansErreur(journal);
  });
  test('le nom du parcours : jamais un mot coupé en son milieu ; sous 360 points l\'étoile laisse sa place au nom', async ({ page, journal }) => {
    await page.setViewportSize({ width: 393, height: 852 }); await ouvrirParcours(page, 'imperatrice'); const h = page.locator('#mName'), vu = [];
    const { PARCOURS } = await page.evaluate(() => import('./parcours.js').then(m => ({ PARCOURS: Object.fromEntries(Object.entries(m.PARCOURS).map(([k, v]) => [k, v.nom])) })));
    const longs = Object.values(PARCOURS).sort((a, b) => Math.max(...b.split(/[\s-]+/).map(m => m.length)) - Math.max(...a.split(/[\s-]+/).map(m => m.length))).slice(0, 25).concat(Object.values(PARCOURS).sort((a, b) => b.length - a.length).slice(0, 25));
    for (const [l, hh, etoile] of [[430, 932, true], [393, 852, true], [375, 667, true], [360, 640, true], [359, 640, false], [320, 568, false]]) {
      await page.setViewportSize({ width: l, height: hh }); await page.waitForTimeout(300);
      expect(await page.locator('#mFav').isVisible(), `${l} points : l'étoile ${etoile ? 'est là' : 's\'efface'}`).toBe(etoile);
      for (const n of longs) { await h.evaluate((e, n) => { e.textContent = n; dispatchEvent(new Event('resize')); }, n); const r = await nom(page); if (r.coupes.length || r.tronque) vu.push(`${l} · ${n}${r.coupes.length ? ' [coupé : ' + r.coupes.join(', ') + ']' : ''}${r.tronque ? ' [tronqué]' : ''}`); }
    }
    expect(vu, 'noms abîmés').toEqual([]);
    sansErreur(journal);
  });
});

test('mon sac : 14 clubs au départ, un toucher ajoute ou retire, 18 clubs choisis restent 18', async ({ page, journal }) => {
  const faux = await fauxSupabase(); const { user } = await faux.compte('sac154@test.invalid', { pseudo: 'Sac' }); await faux.brancher(page); await connecter(page, user);
  const ouvrir = async () => { await page.goto(CHEMIN); await expect(page.locator('#pickList .hL').first()).toBeVisible(); await page.waitForTimeout(1500); if (await page.locator('#acc.v-sac').isVisible()) return; await page.locator('#pick .acctBtn').first().click(); await page.locator('#accMoi').click(); await page.locator('#accSac').click(); await expect(page.locator('#acc.v-sac')).toBeVisible(); };
  const club = k => page.locator(`#accBody [data-k="${k}"]`), dans = () => page.locator('#accBody [data-k][aria-checked="true"]').evaluateAll(l => l.map(b => b.dataset.k));
  await ouvrir(); await page.locator('#accX, #acc .accX').first().waitFor({ state: 'attached' }).catch(() => {});
  expect(await page.locator('#accBody [data-k]').count()).toBe(18); const depart = await dans();
  expect(depart, 'quatorze clubs, le maximum de la règle').toHaveLength(14); for (const k of ['B7', 'H3', 'H5', 'LW']) expect(depart).not.toContain(k);
  await expect(page.locator('#accSacN')).toContainText('14'); await expect(page.locator('.accSacP')).toContainText('Touche un club pour l’ajouter ou le retirer.');
  expect(await page.evaluate(() => localStorage.getItem('tee.sac')), 'rien n\'est écrit tant qu\'on ne touche à rien').toBeNull();
  await club('LW').click(); await expect(club('LW')).toHaveAttribute('aria-checked', 'true'); await expect(page.locator('#accSacN')).toContainText('15');
  await club('F4').click(); await expect(club('F4')).toHaveAttribute('aria-checked', 'false'); await expect(page.locator('#accSacN')).toContainText('14');
  for (const k of ['F4', 'B7', 'H3', 'H5']) await club(k).click(); await expect(page.locator('#accSacN')).toContainText('18');
  await ouvrir(); expect(await dans(), 'dix-huit clubs choisis ne retombent pas à quatorze').toHaveLength(18); await expect(page.locator('#accSacN')).toContainText('18');
  sansErreur(journal);
});

test('mon sac : un sac choisi avant le lot ne change pas', async ({ page, journal }) => {
  const faux = await fauxSupabase(); const { user } = await faux.compte('sac154b@test.invalid', { pseudo: 'Sac' }); await faux.brancher(page); await connecter(page, user);
  await page.goto(CHEMIN); await page.evaluate(() => localStorage.setItem('tee.sac', JSON.stringify(['DR', 'F7', 'PW', 'SW', 'PT']))); await page.goto(CHEMIN);
  await expect(page.locator('#pickList .hL').first()).toBeVisible(); await page.waitForTimeout(1500);
  if (!await page.locator('#acc.v-sac').isVisible()) { await page.locator('#pick .acctBtn').first().click(); await page.locator('#accMoi').click(); await page.locator('#accSac').click(); }
  await expect(page.locator('#acc.v-sac')).toBeVisible();
  expect(await page.locator('#accBody [data-k][aria-checked="true"]').evaluateAll(l => l.map(b => b.dataset.k))).toEqual(['DR', 'F7', 'PW', 'SW', 'PT']);
  sansErreur(journal);
});

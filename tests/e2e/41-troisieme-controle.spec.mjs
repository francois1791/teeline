// Lot 155 (25 décembre) : troisième contrôle design. Ouvertures animées, rouge réservé à ce qui efface, retour au Profil, 44 points sous le doigt.
import { randomUUID } from 'node:crypto';
import { test, expect, rapide, CHEMIN, versLatLon, marche, gps, menuPartie, ouvrirParcours, demarrerPartie } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
const SORTIE = process.env.TEE_PHOTOS, P = marche('phare', 1, 9), ROUGE = 'rgb(168, 42, 22)', ENCRE = 'rgb(43, 42, 38)';
const photo = (page, n) => SORTIE ? page.screenshot({ path: `${SORTIE}/${n}.png` }) : null;
// la zone qui répond au doigt, autour d'un bouton : on tâte de point en point depuis son milieu
const zone = (page, s, i = 0) => page.locator(s).nth(i).evaluate(e => { const r = e.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2, ok = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  const va = (dx, dy) => { let n = 0; while (n < 200 && ok(X + dx * (n + 1), Y + dy * (n + 1))) n++; return n; }; return [va(-1, 0) + va(1, 0) + 1, va(0, -1) + va(0, 1) + 1]; });
const assez = (z, quoi) => { expect.soft(z[0], quoi + ' : largeur').toBeGreaterThanOrEqual(43); expect.soft(z[1], quoi + ' : hauteur').toBeGreaterThanOrEqual(43); };

for (const [l, h] of [[320, 568], [393, 852]]) test.describe(`${l} × ${h}`, () => {
  test.use({ viewport: { width: l, height: h }, deviceScaleFactor: 2 });
  test('liste : un pays se déplie et se replie en douceur, sans rien perdre', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto(CHEMIN); await page.waitForTimeout(600);
    await page.locator('#pickList [data-act="all"], #pickList .hL').first().click(); await expect(page.locator('#pickAll .hAllT')).toBeVisible(); await page.waitForTimeout(1800);
    const suivre = rg => page.evaluate(async rg => { const T = document.querySelector('.hAllT'), H = [T.offsetHeight], n0 = T.querySelectorAll('.hRow').length; T.querySelector(`[data-rg="${rg}"]`).click();
      const t0 = performance.now(); while (performance.now() - t0 < 900) { await new Promise(requestAnimationFrame); H.push(T.offsetHeight); } return { H: [...new Set(H)], n0, n1: T.querySelectorAll('.hRow').length, enfants: [...T.children].filter(e => e.style.overflow).length }; }, rg);
    const a = await suivre('p:France'); await photo(page, `${l}-liste`); const b = await suivre('p:France');
    console.log(l, 'liste', a.H.length, b.H.length, a.n0, a.n1, b.n1); expect.soft(a.H.length).toBeGreaterThan(4); expect.soft(b.H.length).toBeGreaterThan(4); expect.soft(a.n1).toBeGreaterThan(a.n0); expect.soft(b.n1).toBe(a.n0); expect.soft(a.enfants + b.enfants).toBe(0);
    // deux touchers coup sur coup : l'état final est le bon
    await page.evaluate(() => { const q = s => document.querySelector(s).click(); q('.hAllT [data-rg="p:France"]'); q('.hAllT [data-rg="p:France"]'); q('.hAllT [data-rg="p:France"]'); }); await page.waitForTimeout(700);
    expect.soft(await page.locator('.hAllT .hRow').count()).toBe(a.n1);
  });
  test('Statistiques : pas de rouge sous les lignes, « Voir les coups » arrive et repart en douceur', async ({ page }) => {
    const faux = await fauxSupabase(), { id: moi, user } = await faux.compte(`c155-${l}@test.invalid`, { pseudo: 'Contrôle' }); let id0 = '';
    for (let i = 1; i < 4; i++) { const id = randomUUID(); id0 ||= id; await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, 'imperatrice', 'white', 1, now() - interval '${i} days 3 hours', now() - interval '${i} days', 34, 9, '{4,4,3,4,4,4,3,4,4}')`, [id, moi]); }
    await faux.brancher(page); await connecter(page, user); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto(CHEMIN); await page.locator('#pickList [data-act="membre"]').click();
    await expect(page.locator('.mbF')).toBeVisible(); await page.waitForTimeout(1500); await page.getByText('Parties', { exact: true }).click(); await page.waitForTimeout(900);
    const fond = () => page.locator('.mbEf').first().evaluate(e => getComputedStyle(e).backgroundColor); expect.soft(await fond()).toBe('rgba(0, 0, 0, 0)'); await photo(page, `${l}-parties`);
    const g = page.locator('.mbGl').first(); await g.scrollIntoViewIfNeeded(); const r = await g.boundingBox(); const glisse = async (a, b) => { await page.mouse.move(a, r.y + 20); await page.mouse.down(); await page.mouse.move(b, r.y + 20, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(450); };
    await glisse(r.x + r.width - 60, r.x + r.width - 170); expect.soft(await fond()).toBe(ROUGE); await photo(page, `${l}-corbeille`);
    await glisse(r.x + 60, r.x + 180); expect.soft(await fond()).toBe('rgba(0, 0, 0, 0)');
    await page.locator('.mbGl .mbP').first().click(); await page.waitForTimeout(900); await page.locator('[data-a="coups"]').first().click(); await expect(page.locator('#mp')).toBeVisible();
    await page.waitForFunction(() => document.querySelector('#mpBody .mpSum')); expect.soft(await page.evaluate(() => document.querySelector('#mp').getAnimations({ subtree: true }).length), 'arrivée').toBeGreaterThan(1);
    await page.waitForTimeout(900); await photo(page, `${l}-coups`);
    const d = await page.evaluate(async () => { const m = document.getElementById('mp'); document.getElementById('mpX').click(); const t0 = performance.now(), n = m.getAnimations({ subtree: true }).length; while (!m.hidden && performance.now() - t0 < 2000) await new Promise(requestAnimationFrame); return [n, Math.round(performance.now() - t0), m.className]; });
    console.log(l, 'départ', d); expect.soft(d[0]).toBeGreaterThan(1); expect.soft(d[1]).toBeGreaterThan(120); expect.soft(d[1]).toBeLessThan(900); expect.soft(d[2]).toBe('');
    // Précédent et Suivant du navigateur la rouvrent et la referment
    await page.waitForTimeout(900); await page.goForward(); await expect(page.locator('#mp')).toBeVisible(); await page.waitForTimeout(700); await page.goBack(); await expect(page.locator('#mp')).toBeHidden(); await expect(page.locator('#pickMb')).toBeVisible();
  });
  test('contributeur : la bienvenue, la page vide, le retour au Profil, Mon sac', async ({ page }) => {
    const faux = await fauxSupabase(), { id, user } = await faux.compte(`k155-${l}@test.invalid`, { pseudo: 'Sam' }); await faux.sql('update public.profils set contributeur = true, vip_depuis = now() where id = $1', [id]);
    await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN); await expect(page.locator('#vipA')).toBeVisible(); await page.waitForTimeout(500); await photo(page, `${l}-bienvenue`);
    expect.soft(await page.evaluate(() => { const s = document.querySelector('#vipA svg').getBoundingClientRect(), t = document.querySelector('#vipA .vAIn').getBoundingClientRect(); return s.bottom <= t.top && s.top >= 0 && t.bottom <= innerHeight; })).toBe(true);
    await page.locator('#vALater').click(); await page.locator('.acctBtn').first().click(); await page.locator('#accMoi').click(); await page.locator('#accVR').click();
    await expect(page.locator('#vipM')).toContainText('Ton premier relevé'); await page.waitForTimeout(400); await photo(page, `${l}-releves`);
    await page.locator('#vMX').click(); await expect(page.locator('#vipM')).toBeHidden(); await expect(page.locator('#acc')).toBeVisible(); await expect(page.locator('#accTl')).toHaveText('Profil'); await page.waitForTimeout(400);
    expect.soft(await page.evaluate(() => [window.TEE_ACC(), history.length > 1])).toEqual(['moi', true]);
    if (await page.locator('#accSac').count()) { await page.locator('#accSac').click(); await page.waitForTimeout(500); await photo(page, `${l}-sac`); const n = await page.locator('.accSac button').count(); for (let i = 0; i < n; i++) { await page.locator('.accSac button').nth(i).evaluate(e => e.scrollIntoView({ block: 'center' })); assez(await zone(page, '.accSac button', i), 'club ' + i); }
      expect.soft(await page.evaluate(() => document.querySelector('#acc').scrollWidth <= innerWidth)).toBe(true); } else console.log('pas de sac');
  });
  test('Découvrir sous le doigt', async ({ page }) => {
    await page.goto(CHEMIN); await page.locator('#pickList [data-act="dec"], #pickList .hL').last().click(); await page.waitForTimeout(700);
    if (await page.locator('.dGar button').count()) { for (const i of [0, 1]) { await page.locator('.dGar button').nth(i).scrollIntoViewIfNeeded(); assez(await zone(page, '.dGar button', i), 'Garder, Cacher'); } await photo(page, `${l}-garder`); } else console.log('pas de question Garder');
  });
  // à part : après l'accueil, le Safari d'essai ne suit plus les points GPS inventés ; ici le parcours s'ouvre directement
  test('GPS imprécis en ambre, Mesurer sous le doigt', async ({ page }) => {
    await ouvrirParcours(page, 'phare'); await demarrerPartie(page); await gps(page, versLatLon('phare', P[3]), 18); await page.waitForTimeout(900);
    console.log(l, 'GPS', await page.locator('#gTagG').evaluate(e => [e.className, e.innerText, getComputedStyle(e.querySelector('i')).borderColor])); await photo(page, `${l}-gps`);
    await gps(page, versLatLon('phare', P[4]), 4); await page.waitForTimeout(400); await menuPartie(page, 'mesure'); await page.waitForTimeout(800); for (let i = 0; i < 3; i++) assez(await zone(page, '#mesSeg button', i), 'Mesurer ' + i);
  });
});

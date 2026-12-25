// Lot 152 (25 décembre) : second contrôle design. Une seule croix, rien ne se chevauche, rond = se touche.
import { randomUUID } from 'node:crypto';
import { test, expect, rapide, CHEMIN, versLatLon, marche, gps, menuPartie, coup, ouvrirParcours, demarrerPartie } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
test.use(rapide);
const SORTIE = process.env.TEE_PHOTOS, P = marche('phare', 1, 9);
const photo = (page, n) => SORTIE ? page.screenshot({ path: `${SORTIE}/${n}.png` }) : null;
const aller = (page, p) => gps(page, versLatLon('phare', p));
const croise = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const [l, h] of [[320, 568], [393, 852]]) test.describe(`${l} × ${h}`, () => {
  test.use({ viewport: { width: l, height: h }, deviceScaleFactor: 2 });
  test('en partie : croix, menu, carte de score, repères, Mesurer, repérage', async ({ page }) => {
    await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
    await aller(page, P[3]); await coup(page);
    await menuPartie(page, 'pen'); const croix = {}; const c = s => page.locator(s).evaluate(e => { const r = e.getBoundingClientRect(); return `${r.width} ${getComputedStyle(e).strokeWidth} ${getComputedStyle(e).stroke}`; });
    croix.pen = await c('#penX svg'); await page.locator('#penHZ').click();
    await aller(page, [P[3][0] + 8, P[3][1] + 5]); await page.waitForTimeout(300); await coup(page);
    await page.locator('#toast').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500);
    await photo(page, `${l}-reperes`);
    await page.locator('#bOpt').click(); await page.waitForTimeout(300); croix.menu = await c('#bOpt .cross');
    expect.soft(await page.locator('#gMenu .gmX').evaluate(e => getComputedStyle(e).color)).toBe('rgb(43, 42, 38)');
    await photo(page, `${l}-menu`); await page.locator('#gMenu [data-m="carte"]').click(); await page.waitForTimeout(600);
    expect.soft(await page.locator('#closeSheet').evaluate(e => { const a = getComputedStyle(e, '::after'); return a.width + ' ' + a.backgroundColor; })).toBe('16px rgb(43, 42, 38)');
    await photo(page, `${l}-carte`); await page.locator('#closeSheet').click(); await page.waitForTimeout(400);
    // la feuille d'un coup
    let ok = false; for (let y = 110; y < h * .7 && !ok; y += 12) for (const x of [l / 2, l / 2 - 20, l / 2 + 20]) { await page.mouse.click(x, y); if (await page.locator('#shotBar').isVisible()) { ok = true; break; } }
    expect(ok).toBe(true); croix.coup = await c('#shotX svg');
    // le plus long titre, en allemand
    const place = await page.evaluate(() => { const t = document.getElementById('shotT'), x = document.getElementById('shotX').getBoundingClientRect(), o = []; for (const m of ['Strafschlag · +1 Schlag', 'Ball verloren · +1 Schlag', 'Schlag 12 (prov.) · 245 m', 'Ursprünglicher Ball · 123 m']) { t.textContent = m; const r = document.createRange(); r.selectNodeContents(t); o.push(Math.round(x.left - r.getBoundingClientRect().right)); } t.textContent = 'Strafschlag · +1 Schlag'; return o; });
    console.log(l, 'titre → croix', place); for (const p of place) expect.soft(p).toBeGreaterThanOrEqual(8);
    await photo(page, `${l}-titre`); await page.locator('#shotX').click(); await page.waitForTimeout(400);
    console.log(l, croix); expect.soft(new Set(Object.values(croix)).size).toBe(1); expect.soft(croix.pen).toContain('16 ');
  });
  test('Mesurer, points proches : les deux distances restent l’une à côté de l’autre ; l’étiquette du repérage est du texte', async ({ page }) => {
    await ouvrirParcours(page, 'phare'); await demarrerPartie(page); const D = P[8], A = P[7], n = Math.hypot(D[0] - A[0], D[1] - A[1]);
    await aller(page, [D[0] - (D[0] - A[0]) / n * 22, D[1] - (D[1] - A[1]) / n * 22]); await page.waitForTimeout(300); await menuPartie(page, 'mesure'); await page.waitForTimeout(900);
    const lire = () => page.evaluate(() => { const c = [...document.querySelectorAll('#mesOv svg circle')].slice(-1)[0].getBoundingClientRect(); return { c: [c.x + c.width / 2, c.y + c.height / 2], L: [...document.querySelectorAll('#mesOv .mT')].map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, t: e.textContent }; }) }; });
    const [x, y] = (await lire()).c; let touche = 0, vus = 0; await page.mouse.move(x, y); await page.mouse.down();
    for (const [dx, dy] of [[0, 0], [15, 10], [30, 20], [40, 30], [20, 40], [0, 40], [-30, 25], [-50, 10], [30, -20]]) { await page.mouse.move(x + dx, y + dy, { steps: 3 }); await page.waitForTimeout(100); const { L } = await lire(); if (L.length === 2) { vus++; if (croise(...L)) { touche++; await photo(page, `${l}-proches`); } } }
    if (!touche) { await page.mouse.move(x + 30, y + 20); await page.waitForTimeout(100); await photo(page, `${l}-proches`); }
    await page.mouse.up(); console.log(l, 'recouvrements', touche, 'sur', vus); expect.soft(vus).toBe(9); expect.soft(touche).toBe(0);
    await page.locator('#bOpt').click(); await page.waitForTimeout(500); await menuPartie(page, 'rep'); await page.waitForTimeout(1500);
    await page.locator('#rpTab .rpCol[data-n="3"]').click(); await page.waitForTimeout(1500); await photo(page, `${l}-reperage`);
    expect.soft(await page.locator('#rpTag').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    // « Abandonner » de l'accueil : 44 points sous le doigt, sans mordre sur la ligne voisine
    await page.goto(CHEMIN); await expect(page.locator('.hAb')).toBeVisible(); await page.waitForTimeout(600); await photo(page, `${l}-accueil`);
    const r = await page.locator('.hAb').evaluate(e => { const a = e.getBoundingClientRect(), b = e.parentNode.querySelector('.hL').getBoundingClientRect(); return [Math.round(a.height), Math.round(a.top), Math.round(b.bottom), a.right <= innerWidth]; }); console.log(l, 'Abandonner', r); expect.soft(r[0]).toBeGreaterThanOrEqual(44);
  });
  test('Statistiques, une seule carte : rien de rond qui ne se touche pas, la date entière', async ({ page }) => {
    const faux = await fauxSupabase(), { id: moi, user } = await faux.compte(`c152-${l}@test.invalid`, { pseudo: 'Contrôle' });
    for (let i = 1; i < 4; i++) await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, 'imperatrice', 'white', 1, now() - interval '${i} days 3 hours', now() - interval '${i} days', 34, 9, '{4,4,3,4,4,4,3,4,null}')`, [randomUUID(), moi]);
    await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN); await page.locator('#pickList [data-act="membre"]').click();
    await expect(page.locator('.mbF')).toBeVisible(); await page.waitForTimeout(700); await photo(page, `${l}-stats`);
    expect.soft(await page.locator('.mbF .b').evaluateAll(L => L.map(e => getComputedStyle(e).backgroundColor + getComputedStyle(e).borderRadius))).not.toContain('rgba(43, 42, 38, 0.09)22px');
    await page.getByText('Parties', { exact: true }).click(); await page.waitForTimeout(700); const d = page.locator('.mbP .n i').first(); console.log(await d.innerText().catch(() => 'pas de date')); { await d.scrollIntoViewIfNeeded(); await photo(page, `${l}-parties`); }
  });
});

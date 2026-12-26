// Lot 137 : rien ne saute, rien ne traîne d'un écran sur l'autre. Les places sont lues après chaque image dessinée.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, rapide, ouvrirParcours as ouvrir, CHEMIN } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'no-preference' }));
// touche « sel » et note à chaque image ce que rend « lire » (texte d'une fonction de la page)
// « arrivee » : sur une machine lente, on suit jusqu'à ce que le mouvement soit vraiment fini (8 s au plus), au lieu d'une durée fixe
const suivre = (page, sel, lire, ms = 700, arrivee = null) => page.evaluate(([sel, lire, ms, arrivee]) => new Promise(fini => {
  const f = eval(lire), la = arrivee && eval(arrivee), o = [f()], c = new MessageChannel(), t0 = performance.now(); document.querySelector(sel).click();
  c.port1.onmessage = () => { o.push(f()); const t = performance.now() - t0; if (t < ms || (la && t < 8000 && !la(o))) requestAnimationFrame(image); else fini(o); };
  const image = () => c.port2.postMessage(0); requestAnimationFrame(image); }), [sel, lire, ms, arrivee]);

test('Découvrir : une catégorie s\'ouvre sans que « Jouer » saute', async ({ page, journal }) => {
  await page.setViewportSize({ width: 393, height: 852 }); await page.goto(CHEMIN); await page.locator('#pickList [data-act="decouvrir"]').click(); await expect(page.locator('#pickDec .dC')).toHaveCount(3); await page.waitForTimeout(1500);
  const y = await suivre(page, '#pickDec .dC[aria-controls="dC2"]', `() => document.querySelector('#pickDec .dC span').getBoundingClientRect().top`);
  // lot 162 : fermées, les catégories sont rapprochées (un bouton tous les 88 points, 113 avant) ; « Jouer » ne monte donc plus que de 11 points quand une autre s'ouvre
  expect(Math.abs(y[1] - y[0]), `première image (${y.slice(0, 4).map(v => v.toFixed(1)).join(' ')})`).toBeLessThan(5); expect(Math.abs(y.at(-1) - y[0])).toBeGreaterThan(8); // il bouge bien, mais en glissant
  sansErreur(journal);
});

test('Statistiques : une partie s\'ouvre sans saut à la fin', async ({ page }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('saute@test.invalid', { pseudo: 'Saute' });
  for (const h of [3, 30]) await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, 'imperatrice', 'white', 1, now() - interval '${h} hours', now(), 4, 1, '{4}')`, [randomUUID(), moi]);
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN); await page.locator('#pickList [data-act="membre"]').click();
  await page.locator('.mbSt[data-v="pa"]').click(); await page.waitForTimeout(900);
  const h = await suivre(page, '#mb-pa [data-a="partie"]', `() => { const e = document.querySelector('#mb-pa .mbO'); return e ? e.getBoundingClientRect().height : 0; }`);
  const fin = h.at(-1), avant = [...h].reverse().find(x => Math.abs(x - fin) > .5); expect(fin).toBeGreaterThan(60); expect(fin - avant).toBeLessThan(11);
  expect(h.find(x => x > 0)).toBeLessThan(12); // il part de rien
});

test('Repérage : le nom ne fait pas de pas de côté, à l\'aller ni au retour', async ({ page }) => {
  await ouvrir(page, 'phare'); await page.locator('#explore').click(); await expect(page.locator('#rpTab .rpCol').first()).toBeVisible(); await page.waitForTimeout(1500);
  const lire = `() => { const t = document.getElementById('rpTag'), r = document.getElementById('rpTa'); return [r.textContent, Math.round(r.getBoundingClientRect().left), +getComputedStyle(t).opacity]; }`;
  for (const sel of ['#rpTab .rpCol', '#rpGrid']) { const L = (await suivre(page, sel, lire, 1200, '(o => o.at(-1)[0] !== o[0][0] && o.at(-1)[2] === 1)')).filter(x => x[2] > .05), lieux = {}; for (const [t, x] of L) (lieux[t] ||= new Set()).add(x);
    expect(Object.keys(lieux).length).toBe(2); for (const s of Object.values(lieux)) expect(s.size).toBe(1); await page.waitForTimeout(800); }
});

test('la feuille du style glisse pleine : elle ne se mélange pas à l\'écran du dessous', async ({ page }) => {
  await ouvrir(page, 'phare'); const lire = `() => { const s = document.getElementById('stySh'); return s.hidden ? 1 : +getComputedStyle(s).opacity * +getComputedStyle(s.querySelector('.styIn')).opacity; }`;
  await page.locator('#mSty').click(); await page.waitForTimeout(900); expect(Math.min(...await suivre(page, '#stySh .styX', lire, 500))).toBe(1); await expect(page.locator('#stySh')).toBeHidden();
  expect(Math.min(...await suivre(page, '#mSty', lire, 900))).toBe(1); await expect(page.locator('#stySh')).toBeVisible();
  await page.mouse.click(196, 60); await expect(page.locator('#stySh')).toBeHidden();
});

test('« Abandonner » touché vite dit de garder le doigt ; « Reprendre » reste lisible pendant le chargement', async ({ page }) => {
  await ouvrir(page, 'phare'); await page.locator('#start').click(); await expect(page.locator('#bOpt')).toBeVisible(); await page.waitForTimeout(1500);
  await page.locator('#bOpt').click(); await page.locator('#gMenu [data-m="exit"]').click(); await page.waitForTimeout(500);
  await page.locator('#sxAb').click(); await expect(page.locator('#sxAb')).toHaveText('Garder le doigt appuyé'); await expect(page.locator('#sxAb')).toHaveText('Abandonner', { timeout: 4000 });
  await page.locator('#sxMenu').click(); const b = page.locator('#pickList .hL').first(); await expect(b).toContainText('Reprendre', { timeout: 20_000 }); await page.waitForTimeout(1500);
  const f = await suivre(page, '#pickList .hL', `() => { const e = document.querySelector('#pickList .hL.on'); return e ? [getComputedStyle(e).backgroundColor, +getComputedStyle(document.getElementById('mTop')).zIndex < +getComputedStyle(document.getElementById('pick')).zIndex] : null; }`, 300);
  const vus = f.filter(Boolean); expect(vus.length).toBeGreaterThan(0); for (const v of vus) expect(v).toEqual(['rgba(0, 0, 0, 0)', true]);
});

// Vu dans le simulateur d'iPhone le 23/12 : la bulle « glissez pour marquer » restait pendant une mesure, et la croix s'appelait « Menu de la partie »
test('En partie, la mesure cache la bulle du geste et sa croix ferme', async ({ page, journal }) => {
  await ouvrir(page, 'phare'); await page.locator('#start').click(); await expect(page.locator('body')).toHaveClass(/\bgame\b/);
  await page.evaluate(() => { document.getElementById('aideB').hidden = false; }); await expect(page.locator('#aideB')).toBeVisible();
  await page.locator('#bOpt').click(); await page.locator('#gMenu [data-m="mesure"]').click();
  await expect(page.locator('body')).toHaveClass(/\bmesOn\b/); await expect(page.locator('#aideB')).toBeHidden();
  await page.getByRole('button', { name: 'Fermer', exact: true }).locator('visible=true').click();
  await expect(page.locator('body')).not.toHaveClass(/\bmesOn\b/); await expect(page.locator('#bOpt')).toHaveAttribute('aria-label', 'Menu de la partie');
  sansErreur(journal);
});

// 23/12 : une correction avait mis le trou dessiné devant les mots pendant qu'une catégorie s'ouvrait
test('Découvrir : les mots des catégories restent devant le dessin, même en mouvement', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 }); await page.goto(CHEMIN); await page.locator('#pickList [data-act="decouvrir"]').click(); await expect(page.locator('#pickDec .dC')).toHaveCount(3); await page.waitForTimeout(2600);
  const r = await page.evaluate(() => { document.querySelector('#pickDec .dC').click(); const d = document.getElementById('pickDec'), z = e => getComputedStyle(e); // image du milieu : rien ne monte le dessin, aucun fond de ligne ne coupe un mot
    return { dessin: z(d.querySelector('.dOuv')).zIndex, fonds: [...d.querySelectorAll('.dC')].map(e => z(e).backgroundColor) }; });
  expect(r.dessin).toBe('auto'); expect(new Set(r.fonds)).toEqual(new Set(['rgba(0, 0, 0, 0)']));
});

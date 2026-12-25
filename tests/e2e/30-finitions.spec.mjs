// Lot 149 (25 décembre) : les messages et la feuille d'un coup s'ouvrent et se ferment en douceur, les numéros du Repérage tiennent à 320 points.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, menuPartie, coup } from '../outils/aide.mjs';
const pas = marche('phare', 1, 7);

test('message, feuille d’un coup, Pénalité : chacun s’efface puis disparaît, et revient si on le rappelle', async ({ page, journal }) => {
  await ouvrirParcours(page, 'phare'); await demarrerPartie(page);
  await gps(page, versLatLon('phare', pas[3])); await coup(page);
  await menuPartie(page, 'pen'); await expect(page.locator('#penDlg')).toBeVisible(); await page.waitForTimeout(400);
  await page.mouse.click(190, 120);
  await expect(page.locator('#penDlg')).toHaveClass(/\bout\b/); await expect(page.locator('#penDlg')).toBeHidden();
  await menuPartie(page, 'pen'); await page.locator('#penOB').click();
  await expect(page.locator('#toast')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('toast')).animationName)).toBe('iMs');
  const r = await page.evaluate(async () => { const t = document.getElementById('toast'), w = ms => new Promise(f => setTimeout(f, ms)), o = {};
    teeEfface(t); o.sort = !t.hidden && t.classList.contains('out') && getComputedStyle(t).animationName === 'iMsO';
    t.classList.remove('out'); await w(260); o.rappele = !t.hidden;
    teeEfface(t); await w(400); o.parti = t.hidden && !t.classList.contains('out'); return o; });
  expect(r).toEqual({ sort: true, rappele: true, parti: true });
  let ouvert = false;
  for (let y = 110; y < 620 && !ouvert; y += 15) for (const x of [196, 176, 216]) { await page.mouse.click(x, y); if (await page.locator('#shotBar').isVisible()) { ouvert = true; break; } }
  expect(ouvert).toBe(true); // la feuille finit de monter (plus ou moins vite selon la machine), puis touche le bas de l'écran
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('shotBar').getBoundingClientRect().bottom) - innerHeight), { timeout: 5000 }).toBe(0);
  const f = await page.evaluate(async () => { const b = document.getElementById('shotBar'), h = innerHeight, bas = b.getBoundingClientRect().bottom; document.getElementById('shotX').click(); const anim = b.classList.contains('out') && !b.hidden && getComputedStyle(b).animationName === 'iSbO';
    await new Promise(k => setTimeout(k, 30)); return { pose: Math.round(bas) === h, descend: anim, dessous: getComputedStyle(document.getElementById('gBot')).visibility }; });
  expect(f).toEqual({ pose: true, descend: true, dessous: 'visible' });
  await expect(page.locator('#shotBar')).toBeHidden();
  sansErreur(journal);
});

for (const [l, h] of [[320, 568], [393, 852]]) for (const golf of ['phare', 'chiberta', 'imperatrice'])
  test(`Repérage ${l} × ${h}, ${golf} : aucun numéro coupé ni superposé`, async ({ page }) => {
    await page.setViewportSize({ width: l, height: h }); await ouvrirParcours(page, golf);
    await page.getByRole('button', { name: 'Repérage', exact: true }).first().click(); await page.waitForTimeout(1500);
    const pb = await page.evaluate(() => { const B = [...document.querySelectorAll('#rpNums button')].map(b => ({ n: b.dataset.n, r: b.getBoundingClientRect() })), t = document.getElementById('rpTab').getBoundingClientRect().top, o = [];
      for (const a of B) { if (a.r.bottom > t || a.r.left < 0 || a.r.right > innerWidth || a.r.top < 60) o.push('coupé ' + a.n);
        for (const b of B) if (+a.n < +b.n && a.r.left < b.r.right - .5 && b.r.left < a.r.right - .5 && a.r.top < b.r.bottom - .5 && b.r.top < a.r.bottom - .5) o.push(a.n + ' sur ' + b.n); } return B.length ? o : ['vide']; });
    expect(pb).toEqual([]);
    const loin = await page.evaluate(() => { const L = [...document.querySelectorAll('#rpOv polyline')].map(l => l.getAttribute('points').split(' ')[0].split(',').map(Number)); return [...document.querySelectorAll('#rpNums button')].map((b, i) => { const r = b.getBoundingClientRect(); return [+b.dataset.n, Math.round(Math.hypot(r.x + 9 - L[i][0], r.y + 9 - L[i][1]))]; }).sort((a, b) => b[1] - a[1]).slice(0, 3); });
    console.log(l, golf, JSON.stringify(loin)); expect(loin[0][1], 'un numéro reste près de son départ').toBeLessThan(42);
  });

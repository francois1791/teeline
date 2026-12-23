import { test, ouvrirParcours, demarrerPartie, versLatLon, marche, gps, coup, dansLeTrou, menuPartie, sansBulleAuto, rapide, drapeau } from '../outils/aide.mjs';
test.use(rapide);
const lit = async (page, n) => { await page.waitForTimeout(900); const r = await page.evaluate(() => { const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e || /SCRIPT|STYLE/.test(e.tagName) || !e.checkVisibility({ visibilityProperty: true })) continue; const t = (e.closest('b,span,small,text,div')?.textContent || '').trim(); if (t.length < 60 && /\d\s?(m|yd|km|mi|km\/h|mph)\b/.test(t)) o.add(t); } for (const e of document.querySelectorAll('[aria-label]')) { const t = e.getAttribute('aria-label'); if (/\d+ (mètres|m|yards)\b/.test(t) && e.checkVisibility()) o.add('A:' + t.slice(0, 80)); } return [...o]; }); console.log('§' + n, JSON.stringify(r).slice(0, 600)); };
test('yards en partie', async ({ page }) => {
  test.setTimeout(150000);
  await page.addInitScript(() => localStorage.setItem('tee.unite', 'yd'));
  await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page); await gps(page, versLatLon('phare', marche('phare', 1, 5)[2])); await lit(page, 'partie');
  await coup(page); await gps(page, versLatLon('phare', marche('phare', 1, 5)[3])); await coup(page); await page.waitForTimeout(5200); await lit(page, 'coups');
  await page.locator('#gBot').waitFor(); const c = page.locator('.chip, [data-shot], .mk').first(); console.log('§n', await c.count());
  await menuPartie(page, 'mesure'); await lit(page, 'mesure'); await page.locator('#bOpt').click(); await page.waitForTimeout(600);
  await menuPartie(page, 'carte'); await lit(page, 'carte'); await page.locator('#closeSheet').click(); await page.waitForTimeout(500);
  await gps(page, versLatLon('phare', drapeau('phare', 1))); await dansLeTrou(page); await lit(page, 'trou fini');
});

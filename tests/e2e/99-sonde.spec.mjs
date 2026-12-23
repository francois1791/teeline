import { test, expect, ouvrirParcours, demarrerPartie, donnees, versLatLon, marche, gps, coup, dansLeTrou, etatPartie, rapide, reprendre, menuPartie, sansBulleAuto, ouvrirAccueil, jouerTrou, drapeau } from '../outils/aide.mjs';
test.use(rapide); test.describe.configure({ mode: 'parallel' });
const S = '/tmp/sonde/'; const vu = p => p.evaluate(() => { const o=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); while(w.nextNode()){const e=w.currentNode.parentElement,t=w.currentNode.data.trim(); if(!t||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue; const r=e.getBoundingClientRect(); if(r.width&&r.bottom>0&&r.top<innerHeight)o.push(t);} return o.join(' | ').slice(0,700); });
const dit = (n, ...x) => console.log('§' + n, ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
test('memoire pleine', async ({ page, journal }) => {
  await ouvrirParcours(page, 'imperatrice'); await sansBulleAuto(page); await demarrerPartie(page);
  await page.evaluate(() => { const v = Storage.prototype.setItem; Storage.prototype.setItem = function (k, x) { if (this === localStorage && String(x).length > 20) throw new DOMException('plein', 'QuotaExceededError'); return v.call(this, k, x); }; });
  await gps(page, versLatLon('imperatrice', marche('imperatrice', 1, 4)[1])); await coup(page); dit('plein', await vu(page)); await dansLeTrou(page).catch(e => dit('plein KO', e.message.slice(0, 200))); dit('plein fin', await vu(page), journal.erreurs || Object.keys(journal));
});
test('trou sans coup, puis retour et suppression', async ({ page, journal }) => {
  await ouvrirParcours(page, 'imperatrice'); await sansBulleAuto(page); await demarrerPartie(page);
  await gps(page, versLatLon('imperatrice', drapeau('imperatrice', 1))); await dansLeTrou(page).catch(e => dit('sans KO', e.message.slice(0, 200)));
  dit('sanscoup', await vu(page), await etatPartie(page, 'imperatrice')); await page.screenshot({ path: S + 'sanscoup.jpg' });
  await page.locator('#nextTee').click(); await page.waitForTimeout(800); dit('trou2', await vu(page));
  await menuPartie(page, 'score').catch(e => dit('menu', e.message.slice(0, 100))); await page.waitForTimeout(500); dit('carte', await vu(page)); await page.screenshot({ path: S + 'carte.jpg' });
});
test('deux golfs a la fois', async ({ page, journal }) => {
  await ouvrirParcours(page, 'imperatrice'); await sansBulleAuto(page); await demarrerPartie(page); await gps(page, versLatLon('imperatrice', marche('imperatrice', 1, 4)[1])); await coup(page);
  await ouvrirParcours(page, 'chiberta').catch(e => dit('deux', e.message.slice(0, 150))); dit('deux menu', await vu(page)); await demarrerPartie(page); await gps(page, versLatLon('chiberta', marche('chiberta', 1, 4)[1])); await coup(page);
  await ouvrirAccueil(page).catch(e => dit('acc', e.message.slice(0, 100))); await page.waitForTimeout(900); dit('deux accueil', await vu(page)); await page.screenshot({ path: S + 'deux.jpg' });
});
test('depart au 10, 18 trous', async ({ page, journal }) => {
  await ouvrirParcours(page, 'chiberta'); await sansBulleAuto(page); await demarrerPartie(page, { trou: 10 }); await jouerTrou(page, 'chiberta', 10); await page.locator('#nextTee').click(); await page.waitForTimeout(700);
  dit('dix', await vu(page)); await menuPartie(page, 'score').catch(() => {}); await page.waitForTimeout(500); dit('dix carte', await vu(page)); await page.screenshot({ path: S + 'dix.jpg' });
});
test('fin de partie : recharger, precedent', async ({ page, journal }) => {
  test.setTimeout(240000); await ouvrirParcours(page, 'imperatrice'); await sansBulleAuto(page); await demarrerPartie(page);
  for (let n = 1; n <= 9; n++) { await gps(page, versLatLon('imperatrice', marche('imperatrice', n, 4)[1])); await coup(page); await gps(page, versLatLon('imperatrice', drapeau('imperatrice', n))); await dansLeTrou(page); await page.locator('#nextTee').click(); await page.waitForTimeout(400); }
  await page.waitForTimeout(1200); dit('fin', await vu(page)); await page.reload(); await page.waitForTimeout(5000); dit('fin rechargée', await vu(page)); await page.screenshot({ path: S + 'fin.jpg' });
  await page.goBack().catch(() => {}); await page.waitForTimeout(2500); dit('fin precedent', await vu(page)); await ouvrirAccueil(page).catch(() => {}); await page.waitForTimeout(900); dit('fin accueil', await vu(page));
});

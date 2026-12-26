// Annuler un coup sur le gros bouton (lot 164, choix de francois du 26 décembre : « la barre se vide »).
// Le coup marqué, le bouton attend au bout de la piste cinq secondes, la couleur se vide vers lui, et le ramener à sa place annule. Le tableau de score reste à l'écran.
// Près du drapeau, ramené au milieu il annule, emmené jusqu'au drapeau il finit le trou, et le doigt posé ailleurs que sur lui fait le geste d'habitude.
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
import { test, expect, rapide, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, drapeau, gps, glisser, pointPanneau, etatPartie, sansBulleAuto, enregistrerCapture } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'phare', P = marche(ID, 1, 9), PIN = drapeau(ID, 1);
const aller = (page, p) => gps(page, versLatLon(ID, p));
const balles = async page => ((await etatPartie(page, ID))?.shots?.[1] || []).length;
// ce que montre le panneau : la case noire du tableau (vide s'il n'est pas à l'écran), les mots de la piste, la place du bouton en parts de son trajet, le bord gauche de la couleur
const lu = page => page.evaluate(() => { const g = document.getElementById('gBot'), b = document.getElementById('ball'), t = document.getElementById('remB'), v = e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 0,
  px = k => parseFloat(b.style.getPropertyValue(k)) || 0, L = b.clientWidth - 68, m = b.querySelector('.mTx b'), G = document.getElementById('remG');
  return { note: g.classList.contains('note'), pres: g.classList.contains('pres'), noire: v(t) ? t.querySelector('.r1 i.c')?.textContent || '' : '', mots: m.textContent, x: +(px('--x') / L).toFixed(2), a: px('--a'), mot: v(G) ? G.textContent : '', L }; });
const partie = async (page, p = P[3]) => { await ouvrirParcours(page, ID); await sansBulleAuto(page); await demarrerPartie(page); await aller(page, P[0]); await expect(page.locator('#gBot')).toHaveClass(/\bsc\b/); await aller(page, p); };
const noteOn = page => expect(page.locator('#gBot')).toHaveClass(/\bnote\b/), noteOff = (page, t = 9000) => expect(page.locator('#gBot')).not.toHaveClass(/\bnote\b/, { timeout: t });
// ramener le bouton qui attend, de k parts du trajet (1 : jusqu'à sa place, loin du drapeau ; près du drapeau sa place est à .5)
const ramener = async (page, k, lache = true) => { const { L } = await lu(page); await glisser(page, -L * k, lache); };
// le tableau revient en 0,2 s quand le mot du geste s'en va : on attend sa case noire
const noire = (page, k, mot) => expect.poll(async () => (await lu(page)).noire, { message: mot }).toBe(k);
// le doigt est déjà posé : il emmène le bouton de k parts du trajet
const ramener0 = async (page, k) => { const { L } = await lu(page), [x, y] = await pointPanneau(page); await page.mouse.move(x - L * k, y, { steps: 6 }); };
const marquer = async page => { const { L } = await lu(page); await glisser(page, L + 10); await noteOn(page); };


for (const pause of [0, 40]) test(`sonde ${pause}`, async ({ page, journal }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await partie(page, [PIN[0] + 4, PIN[1] + 4]); await page.waitForTimeout(500);
  await page.evaluate(() => { const b = document.getElementById('ball'), t0 = performance.now(); window.__j = [];
    for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'gotpointercapture', 'lostpointercapture', 'mousedown', 'mouseup', 'dragstart', 'selectstart']) addEventListener(k, e => { __j.push([Math.round(performance.now() - t0), k, Math.round(e.clientX ?? -1), e.target.id || e.target.className || e.target.tagName, e.button, e.isPrimary, document.getElementById('gBot').className, b.style.getPropertyValue('--x')].join(' ')); }, true); });
  const [, y] = await pointPanneau(page), piste = await page.locator('#ball').boundingBox(), mil = piste.x + piste.width / 2, L = piste.width - 68;
  const tirer = async dx => { await page.mouse.move(mil, y); await page.mouse.down(); if (pause) await page.waitForTimeout(pause); for (let i = 1; i <= 8; i++) { await page.mouse.move(mil + dx * i / 8, y); if (pause) await page.waitForTimeout(pause); } await page.mouse.up(); };
  await marquer(page); await tirer(0); await page.waitForTimeout(300); await page.evaluate(() => __j.push('---- second')); await tirer(L / 2 + 10); await page.waitForTimeout(500);
  console.log('§ ' + pause + ' balles ' + await balles(page) + ' L ' + L + ' mil ' + mil + ' toast ' + await page.evaluate(() => document.getElementById('toast')?.textContent) + '\n§ ' + (await page.evaluate(() => __j)).join('\n§ ') + '\n§ erreurs ' + JSON.stringify(journal.erreurs));
});

// Un appel reçu ou l'app fermée pendant qu'on se sert du gros bouton (passage du 26 décembre, 12 h 47)
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';
import { test, expect, reprendre, rapide, sansErreur, ouvrirParcours, demarrerPartie, versLatLon, marche, drapeau, gps, glisser, pointPanneau, etatPartie, sansBulleAuto, enregistrerCapture } from '../outils/aide.mjs';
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


// Un appel arrive : l'iPhone reprend le doigt (pointercancel) et cache l'app, puis le joueur revient.
const cachable = page => page.addInitScript(() => { let c = false; for (const k of ['hidden', 'visibilityState']) Object.defineProperty(document, k, { configurable: true, get: () => k === 'hidden' ? c : c ? 'hidden' : 'visible' }); window.__cacher = v => { c = v; document.dispatchEvent(new Event('visibilitychange')); }; });
const appel = async (page, ordre) => { await page.evaluate(ordre => { const lache = () => document.getElementById('ball').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1, isPrimary: true, clientX: 0 }));
  if (ordre === 'doigt') { lache(); __cacher(true); } else { __cacher(true); lache(); } }, ordre); await page.mouse.up(); await page.waitForTimeout(700); await page.evaluate(() => __cacher(false)); await page.waitForTimeout(700); };
const libre = async page => { const d = await lu(page); expect(d.note, 'plus de compte à rebours').toBe(false); expect(d.x, 'le bouton est à sa place').toBe(d.pres ? .5 : 0); expect(d.mots).toBe('Glisser pour marquer'); };

for (const ordre of ['doigt', 'app']) test(`appel pendant le glissé (${ordre} d'abord) : rien n'est noté, puis on marque normalement`, async ({ page, journal }) => {
  await cachable(page); await partie(page); const { L } = await lu(page);
  await glisser(page, L + 10, false); await appel(page, ordre); expect(await balles(page), 'le doigt n\'a pas été levé par le joueur').toBe(0); await libre(page);
  await marquer(page); expect(await balles(page)).toBe(1); sansErreur(journal);
});
for (const ordre of ['doigt', 'app']) test(`appel pendant qu'on annule (${ordre} d'abord) : le coup reste, la piste est libre au retour`, async ({ page, journal }) => {
  await cachable(page); await partie(page); await marquer(page); await page.waitForTimeout(400);
  await ramener(page, .95, false); await appel(page, ordre); expect(await balles(page), 'rien n\'est annulé').toBe(1); await libre(page);
  await page.waitForTimeout(1000); await gps(page, versLatLon(ID, P[4])); await page.waitForTimeout(600); await marquer(page); expect(await balles(page)).toBe(2); sansErreur(journal);
});
test('appel pendant « dans le trou » : le trou n\'est pas fini', async ({ page, journal }) => {
  await cachable(page); await partie(page, [PIN[0] + 4, PIN[1] + 4]); await marquer(page); await noteOff(page); const { L } = await lu(page);
  await glisser(page, -L, false); await appel(page, 'doigt'); expect((await etatPartie(page, ID)).done?.[1]).toBeFalsy(); expect(await balles(page)).toBe(1); await libre(page); sansErreur(journal);
});
test('app fermée pendant les cinq secondes, puis « Reprendre » : le coup est là, la piste est libre', async ({ page, journal }) => {
  await partie(page); await marquer(page); await page.reload(); await reprendre(page, /1 coup/); expect(await balles(page)).toBe(1); await libre(page); sansErreur(journal);
});

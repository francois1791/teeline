// L'iPhone reprend parfois la mémoire de la carte 3D (app passée derrière, téléphone à court de mémoire) : la carte se vide, puis il la rend.
// Pendant ce temps la partie doit continuer, et la carte doit revenir d'elle-même, à l'identique.
import { test, expect, sansErreur, rapide, ouvrirParcours, demarrerPartie, gps, versLatLon, marche, coup, etatPartie } from '../outils/aide.mjs';
test.use(rapide);
const ID = 'imperatrice', P = marche(ID, 1, 5);
// combien de points de la carte ne sont pas du papier vide, lus dans une photo de l'écran (le haut, sans l'en-tête ni le panneau)
async function dessin(page) {
  const b = (await page.screenshot({ clip: { x: 20, y: 90, width: 350, height: 340 } })).toString('base64');
  return page.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0);
    const d = q.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 4; k < d.length; k += 4) if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 24) n++; return Math.round(1000 * n / (c.width * c.height)) / 10; }, b);
}
// perdue : le contexte 3D a disparu (Chrome vide alors la carte, Safari garde la dernière image) ; redessinée : l'app s'est remise à dessiner depuis qu'il est revenu
const carte = page => page.evaluate(() => { const gl = document.querySelector('#view canvas').getContext('webgl2'); return gl.isContextLost() ? 'perdue' : gl.getParameter(gl.CURRENT_PROGRAM) ? 'redessinée' : 'revenue, pas dessinée'; });
test('la carte 3D perdue par le téléphone : la partie continue, puis la carte revient seule', async ({ page, journal }) => {
  await ouvrirParcours(page, ID); await demarrerPartie(page); await gps(page, versLatLon(ID, P[1])); await coup(page); await page.waitForTimeout(6000);
  const avant = await dessin(page); expect(avant, 'la carte est dessinée').toBeGreaterThan(5);
  await page.evaluate(() => { const gl = document.querySelector('#view canvas').getContext('webgl2'); window.__perte = gl.getExtension('WEBGL_lose_context'); window.__perte.loseContext(); });
  await expect.poll(() => carte(page)).toBe('perdue');
  await gps(page, versLatLon(ID, P[3])); await coup(page); // sans carte, on marque quand même sa balle
  await expect.poll(async () => (await etatPartie(page, ID)).shots[1].length).toBe(2);
  await gps(page, versLatLon(ID, P[1])); await page.waitForTimeout(300);
  await page.evaluate(() => window.__perte.restoreContext());
  await expect.poll(() => carte(page), { timeout: 15000 }).toBe('redessinée');
  await expect.poll(() => dessin(page), { message: 'la carte est revenue', timeout: 15000 }).toBeGreaterThan(avant * .6);
  sansErreur(journal);
});

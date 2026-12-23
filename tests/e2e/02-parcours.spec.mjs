// Les 4 parcours et chacun de leurs trous : écran de départ, Repérage trou par trou.
import { test, expect, sansErreur, ouvrirParcours, GOLFS, donnees, rapide, enregistrerCapture } from '../outils/aide.mjs';

test.use(rapide);

for (const [id, g] of Object.entries(GOLFS)) {
  test(`${g.nom} : écran de départ et Repérage des ${g.trous} trous`, async ({ page, journal }) => {
    const D = donnees(id);
    await ouvrirParcours(page, id);
    // 1er trou : le 1 ou le 10 sur un 18 trous, toujours le 1 sur un 9 trous
    const premier = page.locator('#mTab').getByRole('radiogroup', { name: '1er trou' });
    if (g.trous === 9) await expect(premier).toHaveCount(0);
    else await expect(premier.getByRole('radio')).toHaveText(['Trou 1', 'Trou 10']);
    // choix 18 / 9 trous : seulement sur les parcours de 18 trous
    const choixTrous = page.locator('#mTab').getByRole('radiogroup', { name: 'Trous' });
    if (g.trous === 9) await expect(choixTrous).toHaveCount(0);
    else await expect(choixTrous.getByRole('radio')).toHaveText(['18 trous', '9 trous']);
    await page.screenshot({ path: enregistrerCapture(`parcours-${id}-depart.png`) });

    await page.locator('#explore').click();
    await page.waitForFunction(() => document.body?.classList.contains('explore'));
    const cases = page.locator('#rpTab button');
    await expect(cases).toHaveCount(g.trous);
    // le tableau « TROU / PAR / M » reprend la carte de score du fichier de données
    const tableau = (await page.locator('#rpTab').innerText()).replace(/\s+/g, ' ');
    for (const h of D.holes) expect(tableau, `trou ${h.n}`).toContain(` ${h.n} ${h.par} ${h.dist[g.depart]}`);
    for (const h of D.holes) {
      await cases.nth(h.n - 1).click();
      await expect(page.locator('#rpTag')).toContainText(new RegExp(`TROU ${h.n}(?!\\d)`, 'i'));
      await expect(page.locator('#rpTag')).toContainText(new RegExp(`PAR ${h.par}`, 'i'));
      // retour au tableau pour le trou suivant
      if (await page.locator('#rpGrid').isVisible()) await page.locator('#rpGrid').click();
      else await page.goBack();
      await expect(cases.first()).toBeVisible();
    }
    sansErreur(journal);
  });
}

// L'en-tête du Repérage dépassait de quelques points à droite : la croix pour fermer était coupée sur la plupart des iPhone.
for (const [nom, largeur, hauteur] of [['iPhone SE', 375, 667], ['iPhone 16', 393, 852], ['iPhone 17 Pro', 402, 874]])
  test(`Repérage sur ${nom} (${largeur} points de large) : la croix est entière et se touche`, async ({ page, journal }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await ouvrirParcours(page, 'phare');
    await page.locator('#explore').click();
    await expect(page.locator('#rpTab')).toBeVisible();
    for (const sel of ['#rpX', '#rpTag']) {
      const b = await page.locator(sel).boundingBox();
      expect(b.x, `${sel} à gauche`).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width, `${sel} à droite`).toBeLessThanOrEqual(largeur);
    }
    const x = await page.locator('#rpX').boundingBox();
    expect(Math.min(x.width, x.height), 'assez grande pour un doigt').toBeGreaterThanOrEqual(43.5);
    await page.locator('#rpX').click();
    await expect(page.locator('#start')).toBeVisible();
    sansErreur(journal);
  });

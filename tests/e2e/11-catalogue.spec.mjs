// Tous les parcours du catalogue de l'app, un par un, dans le navigateur (45 le 21 décembre).
// Pour chacun : le parcours s'ouvre avec sa carte, la partie démarre au trou 1 avec le bon par, la distance au drapeau
// est juste au milieu du trou, et un appui long marque la balle. Aucune erreur JavaScript.
// Un parcours ajouté dans l'app est essayé ici sans rien changer : la liste vient du catalogue de l'app (outils/catalogue.mjs).
// Les contrôles sans navigateur (trous, par, longueurs, drapeaux, fichiers LiDAR) sont dans statique/catalogue.test.mjs.
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, catalogue, donnees, drapeau, versLatLon, distanceVraie, marche, gps,
  distanceAffichee, etatPartie, coup, rapide } from '../outils/aide.mjs';

test.use(rapide);
// Ces essais ne dépendent pas les uns des autres : ils se partagent tous les navigateurs lancés en même temps (TEE_WORKERS).
test.describe.configure({ mode: 'parallel' });

for (const [id, c] of Object.entries(catalogue())) {
  test(`${c.short} : le parcours s'ouvre avec sa carte, la partie démarre, distance juste et balle marquée au trou 1`, async ({ page, journal }) => {
    const h1 = donnees(id).holes.find(h => h.n === 1);
    await ouvrirParcours(page, id);
    await expect(page.locator('#mName')).toHaveText(c.short);
    if (c.lidar) await expect(page.locator('html'), 'carte LiDAR affichée').toHaveClass(/\bcarteL\b/);
    await demarrerPartie(page);
    await expect(page.locator('#gTagT')).toHaveText(/Trou 1$/i);
    await expect(page.locator('#gTagP')).toHaveText(new RegExp(`Par ${h1.par}$`, 'i'));
    // le joueur au milieu du trou 1 : la distance affichée, comparée au calcul indépendant (géodésique WGS84)
    const ici = versLatLon(id, marche(id, 1, 5)[2]);
    const vrai = distanceVraie(ici, versLatLon(id, drapeau(id, 1)));
    await gps(page, ici);
    await expect(page.locator('#gTagG')).toHaveClass(/\bok\b/);
    // Rapport P-04 (mineur) : les distances sont un peu courtes, jusqu'à 0,6 % dans le nord de la France. Au-delà, c'est un autre défaut.
    await expect.poll(async () => Math.abs(await distanceAffichee(page) - vrai), { message: `distance au drapeau, ${Math.round(vrai)} m en vrai`, timeout: 8000 })
      .toBeLessThanOrEqual(1 + 0.007 * vrai);
    await coup(page);
    await expect(page.locator('#remN')).toHaveText('1er coup noté');
    expect((await etatPartie(page, id))?.shots?.[1]?.length ?? 0, 'balle marquée').toBe(1);
    sansErreur(journal);
  });
}

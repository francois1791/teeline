// Les chiffres de l'espace membre (fairways, greens, putts, drive, clubs…) sont comparés à un calcul indépendant.
// Une partie de neuf trous au Phare est rangée dans la base de test, coup par coup, à des endroits choisis pour connaître la réponse d'avance :
// les distances viennent du calcul géodésique (WGS84), le terrain (fairway, green, rough) d'un test « point dans un contour » écrit ici.
import { randomUUID } from 'node:crypto';
import { test, expect, sansErreur, donnees, versLatLon, distanceVraie, rapide, CHEMIN } from '../outils/aide.mjs';
import { fauxSupabase, connecter } from '../outils/faux-supabase.mjs';

test.use(rapide);

const ID = 'phare', D = donnees(ID);
const dans = ([x, z], p) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) o = !o; } return o; };
const terrain = pt => ['green', 'bunker', 'water', 'fairway', 'tee'].find(k => D.areas.some(a => a.k === k && dans(pt, a.p))) || 'rough';
const metres = (a, b) => distanceVraie(versLatLon(ID, a), versLatLon(ID, b));
const depart = h => (D.tees.find(t => t.h === h.n && t.c === 'white') || { p: h.p[0] }).p;
// vers le drapeau depuis p : [en avant, à droite] en mètres (x va vers l'est, z vers le sud)
const pousse = (p, h, avant, droite = 0) => { const pin = h.p.at(-1), l = Math.hypot(pin[0] - p[0], pin[1] - p[1]), u = [(pin[0] - p[0]) / l, (pin[1] - p[1]) / l]; return [p[0] + u[0] * avant - u[1] * droite, p[1] + u[1] * avant + u[0] * droite]; };
// un point du green à d mètres du drapeau
const surGreen = (h, d) => { const pin = h.p.at(-1); for (let a = 0; a < 360; a += 10) { const p = [pin[0] + d * Math.cos(a * Math.PI / 180), pin[1] + d * Math.sin(a * Math.PI / 180)]; if (terrain(p) === 'green') return p; } throw new Error(`pas de green à ${d} m du drapeau, trou ${h.n}`); };
// un point de la ligne de jeu posé sur le fairway, assez loin du départ et des autres trous
function surFairway(h, mini = 120) {
  for (let i = 1, av = 0; i < h.p.length; i++) { const [a, b] = [h.p[i - 1], h.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < l; s += 2) { const p = [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; if (av + s >= mini && metres(p, h.p.at(-1)) > 60 && terrain(p) === 'fairway') return p; }
    av += l; }
  throw new Error(`pas de fairway trouvé au trou ${h.n}`);
}

test('fairways, greens, putts, drive, pénalités et clubs : les mêmes que ceux d\'un calcul indépendant', async ({ page, journal }) => {
  const par = p => D.holes.filter(h => h.par === p);
  const [A, B, E, F] = par(4), [P5] = par(5), [C, G, H, I] = par(3);
  const coups = [], drives = [], clubs = {}; let putts = 0;
  const jouer = (h, liste) => { let pos = depart(h), no = 0; for (const [genre, p, club] of liste) {
    const fin = genre === 'trou' ? h.p.at(-1) : p || pos, ll = versLatLon(ID, fin);
    if (club && (genre === 'coup' || genre === 'trou') && metres(pos, h.p.at(-1)) > 40) (clubs[club] ||= []).push(metres(pos, fin));
    if (terrain(pos) === 'green' && genre !== 'penalite') putts++;
    coups.push({ trou: h.n, numero: ++no, genre, lat: ll.latitude, lon: ll.longitude, club: club || null, metres: null });
    if (genre !== 'perdu') pos = fin; }
    return liste.filter(c => c[0] !== 'drop').length; };
  const scores = Array(18).fill(null), marque = (h, liste) => { scores[h.n - 1] = jouer(h, liste); };
  // A : fairway, green, deux putts = par
  const a1 = surFairway(A); drives.push(metres(depart(A), a1));
  marque(A, [['coup', a1, 'DR'], ['coup', surGreen(A, 4), 'F7'], ['coup', surGreen(A, 1), 'PT'], ['trou', null, 'PT']]);
  // B : rough à droite, trop court, une approche, un putt = par sauvé
  let b1 = surFairway(B); for (let d = 10; terrain(b1) !== 'rough'; d += 2) b1 = pousse(surFairway(B), B, 0, d); drives.push(metres(depart(B), b1));
  const court = pousse(B.p.at(-1), { p: [b1] }, 30); expect(terrain(court), 'l\'approche du trou B finit hors du green').not.toBe('green');
  marque(B, [['coup', b1, 'DR'], ['coup', court, 'F8'], ['coup', surGreen(B, 2), 'SW'], ['trou', null, 'PT']]);
  // C : sur le green du premier coup, trois putts = bogey
  marque(C, [['coup', surGreen(C, 7), 'F6'], ['coup', surGreen(C, 2), 'PT'], ['coup', surGreen(C, 1), 'PT'], ['trou', null, 'PT']]);
  // par 5 : départ perdu, rejoué du départ, fairway, green au 5e coup, deux putts = double bogey
  const p1 = surFairway(P5), p2 = surFairway(P5, 260);
  marque(P5, [['perdu', depart(P5), 'DR'], ['penalite', depart(P5)], ['coup', p1, 'DR'], ['coup', p2, 'B3'], ['coup', surGreen(P5, 5), 'F9'], ['coup', surGreen(P5, 1), 'PT'], ['trou', null, 'PT']]);
  // E : fairway, zone à pénalité, drop dix mètres en arrière, green, un putt de quatre mètres = bogey
  const e1 = surFairway(E), zone = pousse(e1, E, 25, 15), drop = pousse(zone, E, -10); drives.push(metres(depart(E), e1));
  marque(E, [['coup', e1, 'DR'], ['coup', zone, 'F5'], ['penalite', zone], ['drop', drop], ['coup', surGreen(E, 4), 'F7'], ['trou', null, 'PT']]);
  // F : fairway, puis dedans de loin = eagle, aucun putt
  const f1 = surFairway(F); drives.push(metres(depart(F), f1));
  marque(F, [['coup', f1, 'DR'], ['trou', null, 'F7']]);
  for (const h of [G, H, I]) marque(h, [['coup', surGreen(h, 3), 'F6'], ['coup', surGreen(h, 1), 'PT'], ['trou', null, 'PT']]);
  expect([A, B, C, P5, E, F, G, H, I].map(h => scores[h.n - 1] - h.par), 'la partie voulue').toEqual([0, 0, 1, 2, 1, -2, 0, 0, 0]);
  expect(putts).toBe(15);

  const faux = await fauxSupabase();
  const { id: moi, user } = await faux.compte('chiffres@test.invalid', { pseudo: 'Chiffres' });
  const id = randomUUID(), total = scores.reduce((x, y) => x + (y || 0), 0);
  await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, $3, 'white', 1, now() - interval '3 hours', now(), $4, 9, $5)`, [id, moi, ID, total, scores]);
  for (const c of coups) await faux.sql('insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres) values ($1, $2, $3, $4, $5, $6, $7, $8)', [id, c.trou, c.numero, c.genre, c.lat, c.lon, c.club, c.metres]);
  await faux.brancher(page);
  await connecter(page, user);
  await page.goto(CHEMIN);
  await page.locator('#pickList').getByRole('button', { name: 'Statistiques' }).click();
  for (const k of ['pa', 'je', 'de', 'ap', 'cl']) await page.locator(`#pickMb .mbSt[data-v="${k}"]`).click(); // chaque sujet reste ouvert
  await expect(page.locator('#pickMb .mbCt.o')).toHaveCount(5);
  await expect(page.locator('#pickMb [data-a="jeu"]').first()).toBeVisible();
  const moy = l => l.reduce((x, y) => x + y, 0) / l.length, rond = v => String(Math.round(v)), page0 = page.locator('#pickMb');
  // la ligne de la partie : score, écart, fairways, greens, putts
  await expect(page0.locator('.mbP[data-a="partie"] > span')).toHaveText([/Le Phare/, String(total), '+2', '60 %', '67 %', '15']);
  // le tableau « Jeu »
  for (const [k, v] of Object.entries({ fw: '60 %', gir: '67 %', putts: '1,7', sauves: '33 %', drive: `${rond(moy(drives))} m`, pen: '2,0' }))
    await expect(page0.locator(`[data-a="jeu"][data-v="${k}"] > span`).last(), k).toHaveText(v);
  // où tombent les départs et les approches ; répartition des scores ; où passent les coups (une partie de neuf trous se compte sur 9 trous, lot 148 ; la somme fait le score)
  const texte = (await page0.innerText()).replace(/\s+/g, ' ');
  for (const v of ['0 % GAUCHE 60 % FAIRWAY 20 % DROITE 20 % PERDUES', '89 % GREEN 11 % COURT 0 % CÔTÉS 0 % LONG', '1,0 Birdie 5,0 Par 2,0 Bogey 1,0 Double 0,0 Triple +',
    `SUR 9 TROUS ${total} Putts 15 Approches 11 Départs 6 Petit jeu 1 Pénalités 2`, `Plus long drive ${rond(Math.max(...drives))} m`, 'Plus long putt rentré 4 m', 'Birdies ou mieux 1', 'Pars ou mieux d’affilée 3'])
    expect(texte.toUpperCase(), v).toContain(v.toUpperCase());
  // la distance moyenne de chaque club, à un mètre près
  for (const [k, l] of Object.entries(clubs)) {
    const lu = +(await page0.locator(`[data-a="club"][data-v="${k}"] > span`).nth(2).innerText()).replace(/\D/g, '');
    expect(Math.abs(lu - moy(l)), `${k} : ${lu} m affichés, ${moy(l).toFixed(1)} m calculés`).toBeLessThanOrEqual(1);
  }
  sansErreur(journal);
});

test('une partie sur un parcours inconnu de cette version de l\'app : son total, sans écart, et la moyenne n\'en tient pas compte', async ({ page, journal }) => {
  const faux = await fauxSupabase(), { id: moi, user } = await faux.compte('inconnu@test.invalid', { pseudo: 'Inconnu' });
  for (const [parcours, sc] of [[ID, D.holes.map(h => h.par)], ['parcoursdedemain', Array(18).fill(4)]])
    await faux.sql(`insert into public.parties (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores) values ($1, $2, $3, 'white', 1, now() - interval '3 hours', now(), $4, 18, $5)`, [randomUUID(), moi, parcours, sc.reduce((x, y) => x + y, 0), sc]);
  await faux.brancher(page); await connecter(page, user); await page.goto(CHEMIN);
  await page.locator('#pickList').getByRole('button', { name: 'Statistiques' }).click();
  await page.locator('#pickMb .mbSt[data-v="pa"]').click(); // le sujet « Parties » s'ouvre sur le fil
  const l = page.locator('#pickMb .mbP[data-a="partie"]').filter({ hasText: 'parcoursdedemain' });
  await expect(l.locator('> span').nth(1)).toHaveText('72'); await expect(l.locator('> span').nth(2)).toHaveText('–');
  await expect(page.locator('#pickMb')).not.toContainText('+72'); await expect(page.locator('#pickMb')).not.toContainText('+36');
  sansErreur(journal);
});

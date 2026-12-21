// Tous les parcours du catalogue de l'app (45 le 21 décembre) : contrôles sans navigateur (node --test).
// Pour chaque parcours, ce que l'accueil annonce (trous, par, longueur, couleurs de départ) doit être d'accord avec
// son fichier de données, « Mes parties » doit le connaître avec les mêmes pars, chaque drapeau doit être dans un green,
// l'échelle de la carte doit être juste et sa carte LiDAR complète. Un nouveau parcours ajouté dans l'app est contrôlé ici sans rien changer.
// Les contrôles détaillés des 4 premiers parcours (départs par couleur, longueurs des trous) restent dans donnees.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import geo from 'geographiclib-geodesic';
import { catalogue } from '../outils/catalogue.mjs';

const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); // TEE_APP : une autre copie de l'app
const CHEMIN = process.env.TEE_CHEMIN || '/beta/';
const C = catalogue(), IDS = Object.keys(C);
const { PARCOURS } = await import(pathToFileURL(path.join(DEPOT, CHEMIN, 'parcours.js')).href);
// les fichiers d'une carte LiDAR (voir carte.js) ; sans le relief de la bonne taille, l'app revient à l'ancienne carte sans rien dire
const LIDAR = ['dem_mesh.f32', 'contours.json', 'canopy_vec.json', 'ao.png', 'greenbook.json', 'labels.json', 'bunkers.json', 'hachures.json'];
const COULEUR = { blancs: 'white', jaunes: 'yellow', bleus: 'blue', rouges: 'red', oranges: 'orange' };
const ICI_KM = 1.5; // l'accueil dit « tu es ici » à moins de 1,5 km du centre du parcours

function dedans([x, z], poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ok = !ok;
  }
  return ok;
}

test(`le catalogue annonce ${IDS.length} parcours : aucun fichier de données, dossier LiDAR ou parcours de « Mes parties » en trop`, () => {
  assert.ok(IDS.length >= 4, 'au moins les 4 premiers parcours');
  const fichiers = fs.readdirSync(DEPOT).filter(f => /^data.*\.json$/.test(f)).filter(f => !IDS.some(i => C[i].file === f));
  assert.deepEqual(fichiers, [], `fichiers de données sans parcours dans le catalogue : ${fichiers.join(', ')}`);
  if (IDS.some(i => C[i].lidar)) {
    const dossiers = fs.readdirSync(path.join(DEPOT, 'lidar')).filter(d => !IDS.some(i => C[i].lidar === `lidar/${d}/`));
    assert.deepEqual(dossiers, [], `dossiers LiDAR sans parcours dans le catalogue : ${dossiers.join(', ')}`);
  }
  const enTrop = Object.keys(PARCOURS).filter(i => !C[i]);
  assert.deepEqual(enTrop, [], `parcours de parcours.js absents du catalogue : ${enTrop.join(', ')}`);
  const cles = IDS.map(i => C[i].key);
  assert.equal(new Set(cles).size, cles.length, 'deux parcours ne doivent pas garder leur partie sous la même clé');
  const fich = IDS.map(i => C[i].file);
  assert.equal(new Set(fich).size, fich.length, 'deux parcours ne doivent pas lire le même fichier de données');
});

for (const id of IDS) {
  const c = C[id];
  test(`${id} (${c.short}) : fiche du catalogue, données, « Mes parties », drapeaux et carte LiDAR d'accord`, () => {
    const pb = [];
    const f = path.join(DEPOT, c.file);
    assert.ok(fs.existsSync(f), `fichier de données absent : ${c.file}`);
    const D = JSON.parse(fs.readFileSync(f, 'utf8'));

    // 1. trous, numéros, par, handicaps
    if (D.holes.length !== c.nh) pb.push(`le catalogue annonce ${c.nh} trous, le fichier en a ${D.holes.length}`);
    if (D.holes.map(h => h.n).join() !== Array.from({ length: D.holes.length }, (_, i) => i + 1).join()) pb.push(`trous mal numérotés : ${D.holes.map(h => h.n).join()}`);
    const pars = D.holes.map(h => h.par), total = pars.reduce((a, b) => a + b, 0);
    if (total !== c.par) pb.push(`le catalogue annonce par ${c.par}, la somme des trous donne ${total}`);
    if (pars.some(p => ![3, 4, 5].includes(p))) pb.push(`par hors de 3 à 5 : ${pars.join()}`);
    const hcp = D.holes.map(h => h.hcp).filter(x => x != null);
    if (new Set(hcp).size !== hcp.length) pb.push(`handicaps en double : ${hcp.join()}`);
    for (const h of D.holes) if (!(h.p?.length >= 2)) pb.push(`trou ${h.n} : pas de ligne de jeu`);

    // 2. « Mes parties » calcule le score par rapport au par avec parcours.js
    const p = PARCOURS[id];
    if (!p) pb.push('absent de parcours.js : « Mes parties » ne saura pas calculer le score');
    else {
      if (p.nom !== c.short) pb.push(`parcours.js l'appelle « ${p.nom} », l'accueil « ${c.short} »`);
      if (p.par.join() !== pars.join()) pb.push(`pars de parcours.js (${p.par.join()}) différents du fichier (${pars.join()})`);
    }

    // 3. couleurs de départ proposées et longueur affichée
    if (!c.tees.includes(c.main)) pb.push(`couleur par défaut « ${c.main} » absente des couleurs proposées (${c.tees.join()})`);
    for (const t of c.tees) {
      const sans = D.holes.filter(h => !(h.dist && h.dist[t])).map(h => h.n);
      if (sans.length) pb.push(`couleur ${t} proposée, mais sans distance aux trous ${sans.join()}`);
    }
    const coul = COULEUR[c.lenT];
    if (!coul) pb.push(`couleur de la longueur affichée inconnue : « ${c.lenT} »`);
    else {
      const somme = D.holes.reduce((s, h) => s + ((h.dist || {})[coul] || 0), 0), affiche = +c.len.replace(/\D/g, '');
      if (somme !== affiche) pb.push(`longueur affichée ${affiche} m (${c.lenT}), somme de la carte de score ${somme} m`);
    }

    // 4. le drapeau (fin de la ligne de jeu) de chaque trou est dans un green
    const greens = (D.areas || []).filter(a => a.k === 'green').map(a => a.p);
    const hors = D.holes.filter(h => !greens.some(g => dedans(h.p.at(-1), g))).map(h => h.n);
    if (hors.length) pb.push(`drapeau hors de tout green aux trous ${hors.join()}`);

    // 5. « tu es ici » : le départ du 1 est à moins de 1,5 km du centre donné par le catalogue
    const ll = ([x, z]) => [D.proj.lat0 - z / D.proj.my, D.proj.lon0 + x / D.proj.mx];
    const [la, lo] = ll(D.holes[0].p[0]);
    const km = geo.Geodesic.WGS84.Inverse(c.ll[0], c.ll[1], la, lo).s12 / 1000;
    if (km > ICI_KM) pb.push(`départ du 1 à ${km.toFixed(1)} km du centre du catalogue : l'accueil ne dira pas « tu es ici »`);

    // 6. échelle de la carte (mètres par degré), comparée à la vraie valeur à cette latitude (ellipsoïde du GPS).
    //    Écart connu, Rapport P-04 (mineur) : jusqu'à 0,6 % trop court dans le nord de la France. Au-delà de 0,7 %, c'est une erreur de données.
    const G = geo.Geodesic.WGS84, { lat0, lon0, mx, my } = D.proj;
    const vraiX = G.Inverse(lat0, lon0 - 0.005, lat0, lon0 + 0.005).s12 / 0.01, vraiY = G.Inverse(lat0 - 0.005, lon0, lat0 + 0.005, lon0).s12 / 0.01;
    for (const [nom, v, vrai] of [['est-ouest', mx, vraiX], ['nord-sud', my, vraiY]])
      if (Math.abs(v / vrai - 1) > 0.007) pb.push(`échelle ${nom} de la carte fausse de ${((v / vrai - 1) * 100).toFixed(1)} % : toutes les distances du parcours le seraient`);

    // 7. carte LiDAR complète, relief de la taille de la grille
    if (c.lidar) {
      const dir = path.join(DEPOT, c.lidar);
      const manque = LIDAR.filter(n => !fs.existsSync(path.join(dir, n)));
      if (manque.length) pb.push(`carte LiDAR sans ${manque.join(', ')}`);
      if (fs.existsSync(path.join(dir, 'dem_mesh.f32'))) {
        const n = fs.statSync(path.join(dir, 'dem_mesh.f32')).size / 4;
        if (n !== D.dem.w * D.dem.h) pb.push(`relief LiDAR de ${n} points pour une grille de ${D.dem.w} × ${D.dem.h} : l'app l'ignorerait sans rien dire`);
      }
      for (const n of fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => n.endsWith('.json')) : []) {
        try { JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch (e) { pb.push(`${c.lidar}${n} illisible`); }
      }
    }

    // 8. le tracé du parcours (dessin de l'écran de départ)
    if (!fs.existsSync(path.join(DEPOT, 'traces', `${id}.svg`))) pb.push(`tracé absent : traces/${id}.svg`);

    assert.deepEqual(pb, [], `\n - ${pb.join('\n - ')}`);
  });
}

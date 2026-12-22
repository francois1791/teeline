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
// les fichiers d'une carte LiDAR, tels que carte.js les demande. Sans l'un d'eux, l'app revient à l'ancienne carte sans rien dire ;
// sans relief.bin (altitudes au centimètre, depuis la bêta v119), elle garde le relief au décimètre du fichier de données.
const LIDAR = ['relief.bin', 'contours.json', 'canopy_vec.json', 'ao.png', 'labels.json', 'bunkers.json', 'hachures.json'];
// les apps installées avant la bêta v119 demandent aussi ces deux fichiers (le premier ne fait plus que 4 octets). Les parcours ajoutés depuis n'y sont pas proposés :
// leur dem_mesh.f32 n'existe pas, et il ne manque à personne. Le compte plus bas vérifie que ceux d'avant l'ont gardé.
const ANCIENNES_APPS = ['greenbook.json'];
const COULEUR = { blancs: 'white', jaunes: 'yellow', bleus: 'blue', rouges: 'red', oranges: 'orange' };
const ICI_KM = 2; // l'accueil La ligne ne dit plus « tu es ici » : ce centre sert à la distance de la liste et au vent. Au-delà de 2 km, c'est une erreur de données

function dedans([x, z], poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ok = !ok;
  }
  return ok;
}

const AVEC_MESH = []; // les parcours qui ont encore dem_mesh.f32
const PLATS = []; // relief du fichier de données laissé à plat : sans importance, l'app le remplace par relief.bin et n'affiche aucune altitude
// relief.bin : largeur et hauteur sur deux octets, puis chaque altitude en centimètres, écrite comme un écart avec ses voisines
// (même lecture que lireRelief dans beta/carte.js, écrite ici une seconde fois exprès : une erreur dans l'une se verrait dans l'autre)
function relief(fichier) {
  const o = fs.readFileSync(fichier), w = o.readUInt16LE(0), h = o.readUInt16LE(2), points = new Int32Array(w * h);
  let k = 4;
  for (let i = 0; i < points.length && k < o.length; i++) {
    let z = 0, f = 1, b;
    do { b = o[k++]; z += (b & 127) * f; f *= 128; } while (b > 127);
    const gauche = i % w ? points[i - 1] : 0, haut = i >= w ? points[i - w] : 0, coin = i % w && i >= w ? points[i - w - 1] : 0;
    points[i] = (z % 2 ? -(z + 1) / 2 : z / 2) + gauche + haut - coin;
  }
  return { points, reste: o.length - k };
}
// le relief du fichier de données : des décimètres sur deux octets, en base 64
function grossier(dem) {
  const b = Buffer.from(dem.b64, 'base64'), v = new Float64Array(b.length / 2);
  for (let i = 0; i < v.length; i++) v[i] = b.readInt16LE(i * 2) / 10;
  return v;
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
    if (pars.some(p => ![3, 4, 5, 6].includes(p))) pb.push(`par hors de 3 à 6 : ${pars.join()}`);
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

    // 5. centre du parcours : le départ du 1 est à moins de 2 km du centre donné par le catalogue
    const ll = ([x, z]) => [D.proj.lat0 - z / D.proj.my, D.proj.lon0 + x / D.proj.mx];
    const [la, lo] = ll(D.holes[0].p[0]);
    const km = geo.Geodesic.WGS84.Inverse(c.ll[0], c.ll[1], la, lo).s12 / 1000;
    if (km > ICI_KM) pb.push(`départ du 1 à ${km.toFixed(1)} km du centre du catalogue`);

    // 6. échelle de la carte (mètres par degré), comparée à la vraie valeur à cette latitude (ellipsoïde du GPS).
    //    Les cartes sont dessinées avec la valeur de l'équateur : jusqu'à 0,75 % de moins en Suède, que l'app corrige (echelle, dans fichiers.js).
    //    Au-delà de 1 %, c'est une erreur de données.
    const G = geo.Geodesic.WGS84, { lat0, lon0, mx, my } = D.proj;
    const vraiX = G.Inverse(lat0, lon0 - 0.005, lat0, lon0 + 0.005).s12 / 0.01, vraiY = G.Inverse(lat0 - 0.005, lon0, lat0 + 0.005, lon0).s12 / 0.01;
    for (const [nom, v, vrai] of [['est-ouest', mx, vraiX], ['nord-sud', my, vraiY]])
      if (Math.abs(v / vrai - 1) > 0.01) pb.push(`échelle ${nom} de la carte fausse de ${((v / vrai - 1) * 100).toFixed(1)} % : toutes les distances du parcours le seraient`);

    // 7. carte LiDAR complète, relief de la taille de la grille
    if (c.lidar) {
      const dir = path.join(DEPOT, c.lidar);
      const manque = [...LIDAR, ...ANCIENNES_APPS].filter(n => !fs.existsSync(path.join(dir, n)));
      if (fs.existsSync(path.join(dir, 'dem_mesh.f32'))) AVEC_MESH.push(id);
      if (manque.length) pb.push(`carte LiDAR sans ${manque.join(', ')}`);
      if (fs.existsSync(path.join(dir, 'relief.bin'))) {
        const { points, reste } = relief(path.join(dir, 'relief.bin')), n = D.dem.w * D.dem.h;
        if (points.length !== n || reste) pb.push(`relief de ${points.length} points (${reste} octets de trop ou de moins) pour une grille de ${D.dem.w} × ${D.dem.h} : l'app l'ignorerait sans rien dire`);
        else if (D.dem.b64) { // le relief fin et celui du fichier de données (au décimètre) sont le même terrain, au même endroit
          const g = grossier(D.dem), e = []; let plat = true;
          for (let i = 0; i < n; i++) { if (g[i] !== g[0]) plat = false; if (i % 7 === 0) e.push(Math.abs(points[i] / 100 - g[i])); }
          e.sort((a, b) => a - b);
          if (plat) PLATS.push(id); else if (e[e.length >> 1] > 1.5) pb.push(`relief.bin s'écarte de ${e[e.length >> 1].toFixed(1)} m (médiane) du relief du fichier de données`);
        }
      }
      for (const n of fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => n.endsWith('.json')) : []) {
        try { JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch (e) { pb.push(`${c.lidar}${n} illisible`); }
      }
    }

    assert.deepEqual(pb, [], `\n - ${pb.join('\n - ')}`);
  });
}

test('les parcours en ligne avant la bêta v119 gardent dem_mesh.f32, que les apps déjà installées demandent encore', () => {
  assert.ok(AVEC_MESH.length >= 161, `${AVEC_MESH.length} parcours avec dem_mesh.f32, au moins 161 attendus`);
});

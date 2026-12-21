// Données des 4 premiers parcours, contrôlées en détail, sans navigateur (node --test).
// Les autres parcours du catalogue : statique/catalogue.test.mjs.
// Pars, numéros, handicaps, départs de chaque couleur, drapeau dans un green, longueur des trous
// comparée à la carte de score, relief (IGN et LiDAR) sans trou ni valeur absurde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); // TEE_APP : une autre copie de l'app
export const PARCOURS = {
  // couleurs de départ proposées par l'app (beta/index.html, COURSES … tees)
  phare: { fichier: 'data.json', trous: 18, par: 69, couleurs: ['white', 'yellow', 'blue', 'red'] },
  ilbarritz: { fichier: 'data-ilbarritz.json', trous: 9, par: 32, couleurs: ['white', 'yellow', 'blue', 'red'] },
  chiberta: { fichier: 'data-chiberta.json', trous: 18, par: 70, couleurs: ['white', 'yellow', 'blue', 'red'] },
  imperatrice: { fichier: 'data-imperatrice.json', trous: 9, par: 29, couleurs: ['yellow', 'red', 'orange'] },
};
const lire = f => JSON.parse(fs.readFileSync(path.join(DEPOT, f), 'utf8'));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const longueur = l => l.slice(1).reduce((s, p, i) => s + dist(l[i], p), 0);
function dedans([x, z], poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ok = !ok;
  }
  return ok;
}
// Comme l'app (beta/index.html, teeOf) : un départ appartient au trou indiqué, sinon au trou dont la ligne de jeu commence à moins de 60 m
export function departs(D) {
  return D.tees.map(t => {
    if (t.h) return { ...t, trou: t.h };
    let b = null, bd = 60;
    for (const h of D.holes) { const d = dist(h.p[0], t.p); if (d < bd) { bd = d; b = h.n; } }
    return { ...t, trou: b };
  });
}
export function depart(D, h, couleur) { return departs(D).find(t => t.trou === h.n && t.c === couleur)?.p || null; }

for (const [id, P] of Object.entries(PARCOURS)) {
  const D = lire(P.fichier);

  test(`${id} : ${P.trous} trous numérotés 1 à ${P.trous}, par total ${P.par}, pars de 3 à 5, handicaps sans doublon`, () => {
    assert.deepEqual(D.holes.map(h => h.n), Array.from({ length: P.trous }, (_, i) => i + 1));
    assert.equal(D.holes.reduce((s, h) => s + h.par, 0), P.par);
    for (const h of D.holes) assert.ok([3, 4, 5].includes(h.par), `trou ${h.n} : par ${h.par}`);
    const hcp = D.holes.map(h => h.hcp);
    assert.equal(new Set(hcp).size, hcp.length, `handicaps en double : ${hcp}`);
  });

  // Rapport P-07 : le 19 décembre, 9 repères bleus et rouges manquaient au Phare. Ajoutés depuis : ce contrôle passe.
  test(`${id} : chaque trou a une ligne de jeu, et un départ pour chaque couleur proposée dans l'app`, () => {
    const manque = [];
    for (const h of D.holes) {
      assert.ok(h.p?.length >= 2, `trou ${h.n} : ligne de jeu`);
      for (const c of P.couleurs) if (h.dist[c] && !depart(D, h, c)) manque.push(`trou ${h.n} ${c}`);
    }
    // Sans départ de cette couleur, l'app mesure depuis le début de la ligne de jeu (souvent un autre départ)
    assert.deepEqual(manque, [], `départs absents : ${manque.join(', ')}`);
  });

  // Rapport P-07 : le 19 décembre, le trou 5 de Chiberta n'avait pas de green. Ajouté depuis : ce contrôle passe.
  test(`${id} : le drapeau de chaque trou est dans un green`, () => {
    const greens = D.areas.filter(a => a.k === 'green').map(a => a.p);
    const hors = D.holes.filter(h => !greens.some(g => dedans(h.p.at(-1), g))).map(h => h.n);
    assert.deepEqual(hors, [], `trous dont le drapeau n'est dans aucun green : ${hors.join(', ')}`);
  });

  test(`${id} : longueur de chaque trou sur la carte = carte de score, à 5 % près`, { todo: 'Rapport P-07 : écarts entre la carte et la carte de score' }, () => {
    const ecarts = [];
    for (const h of D.holes) for (const [c, m] of Object.entries(h.dist).filter(([c]) => P.couleurs.includes(c))) {
      const t = depart(D, h, c); if (!t || !m) continue;
      const L = longueur([t, ...h.p.slice(1)]);
      const e = (L - m) / m;
      if (Math.abs(e) > 0.05) ecarts.push(`trou ${h.n} ${c} : carte ${Math.round(L)} m, carte de score ${m} m (${e > 0 ? '+' : ''}${Math.round(e * 100)} %)`);
    }
    assert.deepEqual(ecarts, [], ecarts.join('\n'));
  });

  test(`${id} : relief IGN complet, sans valeur absurde`, () => {
    const b = Buffer.from(D.dem.b64, 'base64');
    const v = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
    assert.equal(v.length, D.dem.w * D.dem.h, 'taille de la grille');
    let min = Infinity, max = -Infinity, bizarres = 0;
    for (const x of v) { const m = x / 10; if (m < -5 || m > 200) bizarres++; min = Math.min(min, m); max = Math.max(max, m); }
    assert.equal(bizarres, 0, `altitudes hors de -5..200 m (min ${min}, max ${max})`);
  });
}

test('Le Phare : relief LiDAR (dem_mesh.f32) complet et de la même taille que la grille, sinon l\'app l\'ignore sans rien dire', () => {
  const D = lire('data.json');
  const f = fs.readFileSync(path.join(DEPOT, 'lidar', 'phare', 'dem_mesh.f32'));
  const v = new Float32Array(f.buffer, f.byteOffset, f.length / 4);
  assert.equal(v.length, D.dem.w * D.dem.h, 'carte.js remplace le relief seulement si les tailles sont égales');
  let mauvais = 0, min = Infinity, max = -Infinity;
  for (const x of v) { if (!Number.isFinite(x) || x < -5 || x > 200) mauvais++; else { min = Math.min(min, x); max = Math.max(max, x); } }
  assert.equal(mauvais, 0, `${mauvais} points sans altitude valable`);
  assert.ok(max - min > 10, `relief plat ? (${min} à ${max} m)`);
});

test('Le Phare : fichiers LiDAR lisibles (JSON valides)', () => {
  for (const f of fs.readdirSync(path.join(DEPOT, 'lidar', 'phare')).filter(f => f.endsWith('.json')))
    assert.doesNotThrow(() => JSON.parse(fs.readFileSync(path.join(DEPOT, 'lidar', 'phare', f), 'utf8')), f);
});

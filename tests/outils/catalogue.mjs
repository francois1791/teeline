// Le catalogue des parcours, lu dans la page de l'app elle-même (« const COURSES={…}; » dans index.html).
// Le nombre de parcours change souvent (4 le 19 décembre, 45 le 21) : les tests de l'accueil et du catalogue le suivent tout seuls.
// Pour chaque parcours : short (nom court), name, full (nom du club), sub (« ville · … »), zone (région), ll (latitude, longitude du centre),
// nh (nombre de trous), par, len et lenT (longueur affichée et sa couleur de départ), tees et main (couleurs proposées), file, key, lidar.
// Ce fichier ne dépend pas de Playwright : les contrôles sans navigateur (statique/) s'en servent aussi.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const BANC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : BANC; // TEE_APP : une autre copie de l'app
const CHEMIN = process.env.TEE_CHEMIN || '/beta/';

let cat = null;
export function catalogue() {
  if (cat) return cat;
  const html = fs.readFileSync(path.join(DEPOT, CHEMIN, /\.html$/.test(CHEMIN) ? '' : 'index.html'), 'utf8');
  const a = html.indexOf('const COURSES={'), b = html.indexOf('\n};', a);
  if (a < 0 || b < 0) throw new Error('Catalogue des parcours introuvable dans index.html (« const COURSES={ … }; ») : adapter outils/catalogue.mjs');
  return (cat = vm.runInNewContext(`(${html.slice(a + 'const COURSES='.length, b + 2)})`));
}
export const ville = c => c.sub.split(' · ')[0];
// sans accents ni majuscules, comme la recherche de l'accueil doit le faire
export const sansAccent = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

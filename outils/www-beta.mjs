// Met la BÊTA (la version actuelle de Tee Line) dans www/, à lancer APRÈS « node outils/www.mjs » :
// la bêta est copiée dans www/beta/, avec ce qu'elle lit à la racine (données, tracés, cartes LiDAR, cartes de score),
// et www/index.html renvoie vers beta/. Servira jusqu'à la bascule de la bêta à la racine.
// (Même script que spikes/apple-watch/s1-live-activity/www-beta.mjs de la branche montre.)
import fs from 'node:fs';
import path from 'node:path';

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const beta = path.join(racine, 'beta'), www = path.join(racine, 'www');
if (!fs.existsSync(path.join(www, 'index.html'))) throw new Error('www/ absent : lancer d\'abord « node outils/www.mjs ».');
const exclus = new Set(['sw.js', 'bascule.py', 'LISEZMOI.md']);
let n = 0;
const copier = (de, vers) => {
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    if (exclus.has(e.name) || e.name.startsWith('.')) continue;
    const a = path.join(de, e.name), b = path.join(vers, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copier(a, b); }
    else { fs.copyFileSync(a, b); n++; }
  }
};
fs.mkdirSync(path.join(www, 'beta'), { recursive: true });
copier(beta, path.join(www, 'beta'));
// Ce que la bêta lit à la racine (../…) et que la liste du sw.js racine n'a pas forcément :
// les données de tous les parcours, leurs tracés, les cartes LiDAR et les fiches de cartes.
for (const f of fs.readdirSync(racine)) if (/^data.*\.json$/.test(f)) { fs.copyFileSync(path.join(racine, f), path.join(www, f)); n++; }
for (const d of ['traces', 'lidar', 'cartes']) {
  if (!fs.existsSync(path.join(racine, d))) continue;
  fs.mkdirSync(path.join(www, d), { recursive: true });
  copier(path.join(racine, d), path.join(www, d));
}
fs.writeFileSync(path.join(www, 'index.html'),
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<style>html{background:#ece4d2}</style><script>location.replace("beta/index.html"+location.search+location.hash)</script>\n');
console.log(`Bêta et données copiées dans www/ : ${n} fichiers ; l'app s'ouvrira sur la bêta.`);

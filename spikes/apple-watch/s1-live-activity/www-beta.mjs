// PROTOTYPE (spike S1) — met la BÊTA dans l'app iPhone, sans toucher aux fichiers de l'app.
// À lancer APRÈS « node outils/www.mjs » (qui prépare www/ avec l'app principale) :
//   node outils/www.mjs && node spikes/apple-watch/s1-live-activity/www-beta.mjs && npx cap sync ios
// La bêta est copiée dans www/beta/ et le dossier lidar/ dans www/lidar/ (elle lit les données, polices et bibliothèques à la racine avec ../),
// et www/index.html renvoie vers beta/. Pour revenir à l'app principale : relancer la commande sans ce script.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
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
// La carte LiDAR (styles de carte) est lue à la racine par la bêta (../lidar/…) mais n'est pas dans la liste du sw.js racine.
fs.mkdirSync(path.join(www, 'lidar'), { recursive: true });
copier(path.join(racine, 'lidar'), path.join(www, 'lidar'));
fs.writeFileSync(path.join(www, 'index.html'),
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<style>html{background:#ece4d2}</style><script>location.replace("beta/index.html"+location.search+location.hash)</script>\n');
console.log(`Bêta copiée dans www/beta/ : ${n} fichiers ; l'app iPhone s'ouvrira sur la bêta.`);

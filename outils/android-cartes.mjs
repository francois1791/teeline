// App Android : sort les cartes LiDAR de l'app pour les mettre dans le paquet « cartes » (android/cartes),
// livré à part par le Play Store et installé en même temps que l'app. À lancer APRÈS « npx cap sync android ».
// L'app les lit au même endroit qu'avant (lidar/...), rien ne change pour la page.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const de = path.join(racine, 'android', 'app', 'src', 'main', 'assets', 'public', 'lidar');
const pub = path.join(racine, 'android', 'cartes', 'src', 'main', 'assets', 'public');
const vers = path.join(pub, 'lidar');
fs.rmSync(path.join(racine, 'android', 'cartes', 'src'), { recursive: true, force: true });
fs.mkdirSync(pub, { recursive: true });
if (!fs.existsSync(de)) {
  console.log("Pas de cartes LiDAR dans l'app (www/lidar absent) : paquet « cartes » vide.");
} else {
  fs.renameSync(de, vers);
  const n = fs.readdirSync(vers).length;
  console.log(`Cartes LiDAR de ${n} parcours déplacées dans le paquet « cartes ».`);
}

// Une seule commande pour tout relancer : « npm test » dans le dossier tests/.
// 1. règles d'accès de la base (base de test locale)   2. contrôles des fichiers (données, secrets, projet iPhone)
// 3. l'app dans le navigateur : Chromium, et WebKit (Safari) s'il est installé.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { chromium, webkit } from '@playwright/test';

const etapes = [];
const lancer = (titre, cmd, args) => {
  console.log(`\n=== ${titre} ===\n`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  etapes.push([titre, r.status === 0]);
};
const installe = b => { try { return fs.existsSync(b.executablePath()); } catch (e) { return false; } };

lancer('Base de données : règles d\'accès, vent de chaque parcours (base de test locale, rien sur le serveur réel)', 'node', ['--test', 'base/regles-acces.test.mjs', 'base/vent.test.mjs']);
lancer('Fichiers : données des parcours, catalogue complet, secrets, app installée, projet iPhone', 'node', ['--test', 'statique/donnees.test.mjs', 'statique/catalogue.test.mjs', 'statique/securite.test.mjs', 'statique/fichiers.test.mjs', 'statique/app-legere.test.mjs']);
const projets = [];
if (installe(chromium)) projets.push('--project=chromium'); else console.log('\nChromium absent : lancez une fois « npx playwright install chromium ».');
if (installe(webkit)) projets.push('--project=webkit'); else console.log('\nWebKit (Safari) absent : sur le Mac, lancez une fois « npx playwright install webkit ».');
if (projets.length) lancer('L\'app dans le navigateur (GPS simulé, parties, compte, écrans…)', 'npx', ['playwright', 'test', ...projets, ...process.argv.slice(2)]);

console.log('\n=== Bilan ===');
for (const [t, ok] of etapes) console.log(`${ok ? 'OK    ' : 'ÉCHEC '} ${t}`);
console.log('\nLes « échecs attendus » (expected / todo) sont des problèmes connus du rapport docs/tests/rapport-test-complet.md : ils ne font pas échouer le bilan.');
console.log('Rapport détaillé du navigateur : npm run rapport');
process.exit(etapes.every(([, ok]) => ok) ? 0 : 1);

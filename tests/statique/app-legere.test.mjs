// App légère (constat P-24) : parcours téléchargés à la première ouverture, sans navigateur (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = f => fs.readFileSync(path.join(DEPOT, f), 'utf8');
const saute = !fs.existsSync(path.join(DEPOT, 'beta', 'fichiers.js')) && 'cette copie de l\'app ne télécharge pas encore les parcours à la demande';

test('aucun fichier de parcours n\'est lu sans passer par fichiers.js (sinon il manquerait dans l\'app légère)', { skip: saute }, () => {
  const directs = [];
  for (const f of ['index.html', ...fs.readdirSync(path.join(DEPOT, 'beta')).filter(n => n.endsWith('.js') && n !== 'fichiers.js' && n !== 'sw.js')]) {
    for (const m of lire(`beta/${f}`).matchAll(/fetch\(\s*(?:`\$\{RACINE\}|RACINE\s*\+|BASE\s*\+)[^)]*/g)) directs.push(`${f} : ${m[0].slice(0, 60)}`);
  }
  assert.deepEqual(directs, []);
});

test('fichiers.js part avec l\'app à la bascule, ne contient aucun chemin « ../ » et sait lire la version des deux sw.js', { skip: saute }, () => {
  const b = lire('beta/bascule.py'), f = lire('beta/fichiers.js');
  assert.equal((b.match(/'fichiers\.js'/g) || []).length, 2, 'dans APP et dans CACHE');
  assert.ok(!f.includes('../'), 'chemin ../ dans fichiers.js : la bascule s\'arrêterait');
  const motif = new RegExp(f.match(/\.match\(\/(.+?)\/\)/)[1]);
  for (const sw of ['sw.js', 'beta/sw.js']) assert.match(lire(sw), motif, `version introuvable dans ${sw}`);
});

test('outils/www-leger.mjs : ne laisse dans l\'app que les parcours de la liste de la bascule', { skip: saute }, () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'tee-leger-'));
  try {
    for (const d of ['outils', 'beta', 'www/traces', 'www/lidar/phare', 'www/lidar/ailleurs', 'www/cartes', 'www/beta']) fs.mkdirSync(path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(DEPOT, 'outils', 'www-leger.mjs'), path.join(t, 'outils', 'www-leger.mjs'));
    fs.copyFileSync(path.join(DEPOT, 'beta', 'bascule.py'), path.join(t, 'beta', 'bascule.py'));
    for (const f of ['index.html', 'data.json', 'data-chiberta.json', 'data-ailleurs.json', 'traces/phare.svg', 'traces/ailleurs.svg', 'lidar/phare/ao.png', 'lidar/ailleurs/ao.png', 'cartes/ailleurs.json', 'beta/index.html', 'beta/fichiers.js'])
      fs.writeFileSync(path.join(t, 'www', f), 'x');
    execFileSync('node', [path.join(t, 'outils', 'www-leger.mjs')], { encoding: 'utf8' });
    const reste = fs.readdirSync(path.join(t, 'www'), { recursive: true }).map(String).filter(f => fs.statSync(path.join(t, 'www', f)).isFile()).sort();
    assert.deepEqual(reste, ['beta/fichiers.js', 'beta/index.html', 'data-chiberta.json', 'data.json', 'index.html', 'lidar/phare/ao.png', 'traces/phare.svg']);
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
});

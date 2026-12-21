// Allège www/ : l'app n'emporte plus que les parcours prévus pour marcher sans réseau dès l'installation.
// Les autres parcours sont téléchargés sur le site à leur première ouverture, puis gardés dans le téléphone
// (voir beta/fichiers.js). À lancer APRÈS « node outils/www.mjs » et, pour une app d'essai, après le script
// qui copie la bêta et tous les parcours dans www/ (www-beta.mjs), et AVANT « npx cap sync ».
//
// La liste des parcours emportés est celle de beta/bascule.py (CACHE) : la même que celle de l'app après la bascule.
// Sur une app déjà légère (www/ fait par www.mjs seul), ce script ne retire rien.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const www = path.join(racine, 'www');
if (!fs.existsSync(path.join(www, 'index.html'))) throw new Error('www/ absent : lancer d\'abord « node outils/www.mjs ».');

// ce que l'app emporte, lu dans la liste CACHE de beta/bascule.py
const bascule = fs.readFileSync(path.join(racine, 'beta', 'bascule.py'), 'utf8');
const bloc = (bascule.match(/\nCACHE = \[[\s\S]*?\n\n/) || [])[0];
if (!bloc) throw new Error('liste CACHE introuvable dans beta/bascule.py');
const donnees = new Set([...bloc.matchAll(/'(data[^'/]*\.json)'/g)].map(m => m[1]));
const traces = new Set([...bloc.matchAll(/'traces\/([^'/]+\.svg)'/g)].map(m => m[1]));
const cartes = new Set([...bloc.matchAll(/lidar\/([a-z0-9]+)\//g)].map(m => m[1]));
if (!donnees.size || !cartes.size) throw new Error('beta/bascule.py a changé : aucune donnée ou aucune carte LiDAR dans CACHE.');

const poids = p => !fs.existsSync(p) ? 0 : fs.statSync(p).isDirectory()
  ? fs.readdirSync(p).reduce((s, f) => s + poids(path.join(p, f)), 0) : fs.statSync(p).size;
const mo = o => (o / 1048576).toFixed(1).replace('.', ',') + ' Mo';
const avant = poids(www);
let retires = 0;
const retirer = p => { retires++; fs.rmSync(p, { recursive: true, force: true }); };

for (const f of fs.readdirSync(www)) if (/^data.*\.json$/.test(f) && !donnees.has(f)) retirer(path.join(www, f));
const dTraces = path.join(www, 'traces'), dLidar = path.join(www, 'lidar');
if (fs.existsSync(dTraces)) for (const f of fs.readdirSync(dTraces)) if (!traces.has(f)) retirer(path.join(dTraces, f));
if (fs.existsSync(dLidar)) for (const d of fs.readdirSync(dLidar)) if (!cartes.has(d)) retirer(path.join(dLidar, d));
// les fiches des cartes de score servent à fabriquer les parcours, pas à l'app
if (fs.existsSync(path.join(www, 'cartes'))) retirer(path.join(www, 'cartes'));

console.log(`www/ allégé : ${mo(avant)} avant, ${mo(poids(www))} après (${retires} fichiers ou dossiers retirés).`);
console.log(`Parcours emportés : données de ${donnees.size} parcours, carte LiDAR de ${[...cartes].join(', ')}. Les autres se téléchargent à la première ouverture.`);

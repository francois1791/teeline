// Fichiers de l'app, app installée (manifeste, cache hors ligne) et projet iPhone (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); // TEE_APP : une autre copie de l'app
const lire = f => fs.readFileSync(path.join(DEPOT, f), 'utf8');
const existe = f => fs.existsSync(path.join(DEPOT, f));

test('app principale : chaque fichier de la liste hors ligne (sw.js) existe, sinon l\'installation du cache échoue en entier', () => {
  const sw = lire('sw.js');
  const fonts = [...sw.matchAll(/'(IBMPlex[^']+)'/g)].map(m => `fonts/${m[1]}.woff2`);
  const liste = sw.match(/const FILES=\[([^\]]*)\]/)[1];
  const files = [...liste.matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
  const manque = [...files, ...fonts].filter(f => !existe(f));
  assert.deepEqual(manque, []);
});

test('app principale : l\'app iPhone embarque les fichiers de la liste hors ligne ; ceux que l\'app charge doivent y être', () => {
  // outils/www.mjs copie dans l'app iPhone les fichiers de FILES (sw.js) : un fichier chargé mais absent de FILES manque dans l'app iPhone
  const sw = lire('sw.js'), html = lire('app.html');
  const files = new Set([...sw.match(/const FILES=\[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  const charges = new Set();
  for (const m of html.matchAll(/(?:src|href)="(?!https?:|data:|#|mailto:)([^"?#]+)"/g)) charges.add(m[1].replace(/^\.\//, ''));
  for (const m of html.matchAll(/import\(['"]\.\/([^'"]+)['"]\)|from ['"]\.\/([^'"]+)['"]/g)) charges.add(m[1] || m[2]);
  const absents = [...charges].filter(f => !files.has(f) && existe(f) && !/^(icon-512|manifest)/.test(f));
  assert.deepEqual(absents, []);
});

test('bascule de la bêta : la future liste hors ligne (beta/bascule.py) contient le relief LiDAR et les styles de carte', () => {
  const b = lire('beta/bascule.py');
  for (const f of ['relief.bin', 'ao.png', 'canopy_vec.json', 'contours.json', 'hachures.json', 'labels.json', 'bunkers.json']) assert.match(b, new RegExp(f.replace('.', '\\.')), f);
  for (const f of ['carte.js', 'styles.js']) assert.match(b, new RegExp(`'${f.replace('.', '\\.')}'`), f);
});

test('liens internes des pages : aucun fichier manquant', () => {
  const manque = [];
  for (const page of ['index.html', 'app.html', 'confidentialite.html', 'beta/index.html', 'beta/confidentialite.html']) {
    if (!existe(page)) { manque.push(page); continue; }
    const dir = path.dirname(page);
    for (const m of lire(page).matchAll(/(?:src|href)="(?!https?:|data:|#|mailto:|javascript:|\$\{)([^"?#]+)[^"]*"/g)) {
      if (m[1].includes('${')) continue; // adresse construite par le code (gabarit)
      const f = path.normalize(path.join(dir, m[1]));
      if (!existe(f)) manque.push(`${page} → ${m[1]}`);
    }
  }
  assert.deepEqual(manque, []);
});

test('app installée (écran d\'accueil) : manifeste complet, icônes présentes, portrait, en français', () => {
  for (const f of ['manifest.webmanifest', 'beta/manifest.webmanifest']) {
    const m = JSON.parse(lire(f));
    assert.equal(m.lang, 'fr', `${f} : langue`);
    assert.equal(m.display, 'standalone', `${f} : affichage plein écran`);
    assert.equal(m.orientation, 'portrait', `${f} : orientation`);
    assert.ok(m.name && m.short_name, `${f} : nom`);
    for (const i of m.icons) assert.ok(existe(path.join(path.dirname(f), i.src)), `${f} : icône ${i.src}`);
    assert.ok(m.icons.some(i => i.sizes === '512x512'), `${f} : icône 512`);
  }
  assert.ok(existe('apple-touch-icon.png'), 'icône de l\'écran d\'accueil de l\'iPhone');
});

// ---------- Projet iPhone (Capacitor / Xcode) ----------
// « npm run ios » (sur le Mac) finit par outils/ios-reglages.mjs, qui remet ces réglages à chaque construction. On le lance ici sur une copie
// du projet : c'est le résultat qui part chez Apple qui compte, pas le fichier rangé dans le dépôt.
const projetRegle = (() => {
  let fait = null;
  return () => {
    if (fait) return fait;
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'tee-ios-'));
    try {
      for (const f of ['ios/App/App/Info.plist', 'ios/App/App.xcodeproj/project.pbxproj', 'outils/ios-reglages.mjs']) { fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); fs.copyFileSync(path.join(DEPOT, f), path.join(t, f)); }
      const lancer = () => execFileSync('node', [path.join(t, 'outils', 'ios-reglages.mjs')], { encoding: 'utf8' });
      lancer();
      const plist = fs.readFileSync(path.join(t, 'ios/App/App/Info.plist'), 'utf8'), projet = fs.readFileSync(path.join(t, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
      const encore = lancer();
      return fait = { plist, projet, encore, stable: plist === fs.readFileSync(path.join(t, 'ios/App/App/Info.plist'), 'utf8') };
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  };
})();
const plist = () => projetRegle().plist;
const cle = (k) => plist().match(new RegExp(`<key>${k}</key>\\s*<(string|true|false)\\s*/?>([^<]*)`))?.slice(1);
const liste = (k) => [...(plist().match(new RegExp(`<key>${k}</key>\\s*<array>([\\s\\S]*?)</array>`))?.[1] || '').matchAll(/<string>([^<]*)<\/string>/g)].map(m => m[1]);

test('iPhone : relancer l\'outil de réglages ne change plus rien', () => {
  assert.ok(projetRegle().stable);
  assert.match(projetRegle().encore, /déjà à jour/);
});

test('iPhone : texte de demande de position présent, en français, et qui dit pourquoi', () => {
  const t = cle('NSLocationWhenInUseUsageDescription')?.[1] || '';
  assert.match(t, /position/i);
  assert.match(t, /partie|distance/i);
});

test('iPhone : l\'app annonce le français et l\'anglais (sinon les boutons d\'iOS sortent en anglais sur un iPhone français)', () => {
  assert.deepEqual(liste('CFBundleLocalizations'), ['fr', 'en', 'de', 'es', 'it']);
});

test('iPhone : heure et batterie en encre sur le papier, même en mode sombre', () => {
  assert.equal(cle('UIStatusBarStyle')?.[1], 'UIStatusBarStyleDarkContent');
  assert.equal(cle('UIViewControllerBasedStatusBarAppearance')?.[0], 'false');
});

test('iPhone : chiffrement déclaré (évite la question à chaque envoi sur App Store Connect)', { todo: 'Rapport P-14 : à déclarer par François au premier envoi (l\'app n\'utilise que le HTTPS du système)' }, () => {
  assert.ok(cle('ITSAppUsesNonExemptEncryption'), 'ajouter ITSAppUsesNonExemptEncryption = NO');
});

test('iPhone : app pour iPhone seulement (sinon Apple demande des captures iPad et teste sur iPad)', () => {
  const fam = [...projetRegle().projet.matchAll(/TARGETED_DEVICE_FAMILY = "?([\d,]+)"?;/g)].map(m => m[1]);
  assert.ok(fam.length && fam.every(f => f === '1' || f === '4'), `TARGETED_DEVICE_FAMILY : ${fam.join(' / ')} (1 = iPhone, 4 = montre)`);
});

test('iPhone : portrait seulement, comme l\'app web', () => {
  assert.deepEqual(liste('UISupportedInterfaceOrientations'), ['UIInterfaceOrientationPortrait']);
});

test('iPhone : icône de 1024 px sans transparence', () => {
  const dir = path.join(DEPOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset');
  const png = fs.readdirSync(dir).filter(f => f.endsWith('.png')).map(f => fs.readFileSync(path.join(dir, f)));
  assert.ok(png.length >= 1);
  for (const b of png) {
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20), typeCouleur = b[25];
    assert.equal(w, 1024); assert.equal(h, 1024);
    assert.ok(![4, 6].includes(typeCouleur), 'canal de transparence (refusé par Apple)');
  }
});

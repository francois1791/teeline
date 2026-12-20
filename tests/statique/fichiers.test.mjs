// Fichiers de l'app, app installée (manifeste, cache hors ligne) et projet iPhone (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
  const sw = lire('sw.js'), html = lire('index.html');
  const files = new Set([...sw.match(/const FILES=\[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  const charges = new Set();
  for (const m of html.matchAll(/(?:src|href)="(?!https?:|data:|#|mailto:)([^"?#]+)"/g)) charges.add(m[1].replace(/^\.\//, ''));
  for (const m of html.matchAll(/import\(['"]\.\/([^'"]+)['"]\)|from ['"]\.\/([^'"]+)['"]/g)) charges.add(m[1] || m[2]);
  const absents = [...charges].filter(f => !files.has(f) && existe(f) && !/^(icon-512|manifest)/.test(f));
  assert.deepEqual(absents, []);
});

test('bascule de la bêta : la future liste hors ligne (beta/bascule.py) contient le relief LiDAR et les styles de carte', () => {
  const b = lire('beta/bascule.py');
  for (const f of ['dem_mesh.f32', 'ao.png', 'greenbook.json', 'contours.json']) assert.match(b, new RegExp(f.replace('.', '\\.')), f);
  for (const f of ['carte.js', 'styles.js']) assert.match(b, new RegExp(`'${f.replace('.', '\\.')}'`), f);
});

test('liens internes des pages : aucun fichier manquant', () => {
  const manque = [];
  for (const page of ['index.html', 'confidentialite.html', 'beta/index.html', 'beta/confidentialite.html']) {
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
const plist = () => lire('ios/App/App/Info.plist');
const cle = (k) => plist().match(new RegExp(`<key>${k}</key>\\s*<(string|true|false)\\s*/?>([^<]*)`))?.slice(1);

test('iPhone : texte de demande de position présent, en français, et qui dit pourquoi', () => {
  const t = cle('NSLocationWhenInUseUsageDescription')?.[1] || '';
  assert.match(t, /position/i);
  assert.match(t, /partie|distance/i);
});

test('iPhone : langue de l\'app déclarée en français (sinon des boutons d\'iOS sortent en anglais)', { todo: 'Rapport P-14 : CFBundleDevelopmentRegion = en' }, () => {
  assert.equal(cle('CFBundleDevelopmentRegion')?.[1], 'fr');
});

test('iPhone : chiffrement déclaré (évite la question à chaque envoi sur App Store Connect)', { todo: 'Rapport P-14 : ITSAppUsesNonExemptEncryption absent' }, () => {
  assert.ok(cle('ITSAppUsesNonExemptEncryption'), 'ajouter ITSAppUsesNonExemptEncryption = NO');
});

test('iPhone : app pour iPhone seulement (sinon Apple demande des captures iPad et teste sur iPad)', { todo: 'Rapport P-09 : TARGETED_DEVICE_FAMILY = "1,2"' }, () => {
  const p = lire('ios/App/App.xcodeproj/project.pbxproj');
  const fam = [...p.matchAll(/TARGETED_DEVICE_FAMILY = "?([\d,]+)"?;/g)].map(m => m[1]);
  assert.ok(fam.length && fam.every(f => f === '1'), `TARGETED_DEVICE_FAMILY : ${fam.join(' / ')}`);
});

test('iPhone : portrait seulement, comme l\'app web', { todo: 'Rapport P-14 : paysage autorisé dans Info.plist' }, () => {
  const bloc = plist().match(/<key>UISupportedInterfaceOrientations<\/key>\s*<array>([\s\S]*?)<\/array>/)?.[1] || '';
  assert.doesNotMatch(bloc, /Landscape/);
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

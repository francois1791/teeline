// PROTOTYPE (spike S2) — branche l'Enregistreur dans le projet Xcode, à la place des clics.
// À lancer depuis la racine du dépôt, Xcode FERMÉ, après avoir créé la cible montre dans Xcode (voir LISEZMOI.md) :
//   node spikes/apple-watch/s2-enregistreur/installer.mjs
// On peut le relancer sans risque.
import fs from 'node:fs';
import path from 'node:path';

const ici = path.dirname(new URL(import.meta.url).pathname);
const racine = path.resolve(ici, '../../..');
const ios = path.join(racine, 'ios', 'App');
const stop = m => { console.error('\n✗ ' + m + '\n'); process.exit(1); };

// 1. Le dossier de la cible montre, créé par Xcode (« TeeLineMontre Watch App »).
const montre = fs.readdirSync(ios).find(n => /Watch App$/.test(n) && fs.statSync(path.join(ios, n)).isDirectory());
if (!montre) stop("Je ne trouve pas le dossier de l'appli montre dans ios/App. Fais d'abord l'étape 1 du LISEZMOI (créer la cible dans Xcode).");
const dm = path.join(ios, montre);
for (const f of fs.readdirSync(dm)) if (f.endsWith('.swift')) fs.rmSync(path.join(dm, f));
for (const f of fs.readdirSync(path.join(ici, 'Montre'))) fs.copyFileSync(path.join(ici, 'Montre', f), path.join(dm, f));
console.log(`✓ Code de l'Enregistreur copié dans « ${montre} ».`);

// 2. Réglages de la montre (autorisations, séance en arrière-plan), hors du dossier synchronisé.
const dr = path.join(ios, 'TeeLineMontre-Reglages');
fs.mkdirSync(dr, { recursive: true });
for (const f of fs.readdirSync(path.join(ici, 'Reglages'))) fs.copyFileSync(path.join(ici, 'Reglages', f), path.join(dr, f));

// 3. Côté iPhone : le pont natif, le bloc de l'écran verrouillé (étape É1) et la réception des fichiers de la montre.
const app = path.join(ios, 'App');
const widgets = path.join(ios, 'TeeLineWidgets');
if (!fs.existsSync(path.join(app, 'TeeNatifPlugin.swift')) || !fs.existsSync(widgets)) stop("Le montage S1 est absent (ios/App/App/TeeNatifPlugin.swift ou ios/App/TeeLineWidgets). Dis-le à Claude.");
const e1 = path.resolve(ici, '../e1-widget');
for (const f of fs.readdirSync(path.join(e1, 'App'))) fs.copyFileSync(path.join(e1, 'App', f), path.join(app, f));
for (const f of fs.readdirSync(path.join(e1, 'TeeLineWidgets'))) fs.copyFileSync(path.join(e1, 'TeeLineWidgets', f), path.join(widgets, f));
for (const d of [app, widgets]) fs.copyFileSync(path.join(e1, 'Commun', 'TeePartieAttributs.swift'), path.join(d, 'TeePartieAttributs.swift'));
const plist = path.join(app, 'Info.plist');
let p = fs.readFileSync(plist, 'utf8');
const ajouter = (cle, valeur) => { if (!p.includes(`<key>${cle}</key>`)) p = p.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${cle}</key>\n\t${valeur}\n</dict>\n</plist>\n`); };
for (const cle of ['UIFileSharingEnabled', 'LSSupportsOpeningDocumentsInPlace', 'NSSupportsLiveActivities', 'NSSupportsLiveActivitiesFrequentUpdates']) ajouter(cle, '<true/>');
// La position continue téléphone verrouillé, pour la distance du bloc et pour marquer la balle sans ouvrir l'app.
if (!p.includes('<key>UIBackgroundModes</key>')) ajouter('UIBackgroundModes', '<array>\n\t\t<string>location</string>\n\t</array>');
else if (!/<key>UIBackgroundModes<\/key>\s*<array>[\s\S]*?<string>location<\/string>/.test(p)) p = p.replace(/(<key>UIBackgroundModes<\/key>\s*<array>)/, '$1\n\t\t<string>location</string>');
fs.writeFileSync(plist, p);
console.log("✓ iPhone : bloc de l'écran verrouillé (Marquer la balle), bouton Action, réception des fichiers de la montre.");

// 4. Réglages de compilation de la cible montre dans le projet Xcode.
const pbx = path.join(ios, 'App.xcodeproj', 'project.pbxproj');
let s = fs.readFileSync(pbx, 'utf8');
fs.writeFileSync(pbx + '.avant-s2', s);
const voulu = {
  INFOPLIST_FILE: '"TeeLineMontre-Reglages/Info.plist"',
  CODE_SIGN_ENTITLEMENTS: '"TeeLineMontre-Reglages/TeeLineMontre.entitlements"',
  WATCHOS_DEPLOYMENT_TARGET: '11.0',
  SWIFT_VERSION: '5.0',
};
const retirer = ['SWIFT_DEFAULT_ACTOR_ISOLATION', 'SWIFT_APPROACHABLE_CONCURRENCY', 'SWIFT_UPCOMING_FEATURE_MEMBER_IMPORT_VISIBILITY'];
let n = 0;
s = s.replace(/buildSettings = \{\n([\s\S]*?)\n\t\t\t\};/g, (tout, corps) => {
  if (!/SDKROOT = watchos;/.test(corps) || !/PRODUCT_BUNDLE_IDENTIFIER/.test(corps)) return tout;
  n++;
  let lignes = corps.split('\n').filter(l => {
    const k = l.trim().split(' ')[0];
    return !(k in voulu) && !retirer.includes(k);
  });
  // Ajoutées en tête : l'ordre n'a pas d'importance, et on ne dérange pas les réglages écrits sur plusieurs lignes.
  lignes = [...Object.entries(voulu).map(([k, v]) => `\t\t\t\t${k} = ${v};`), ...lignes];
  return `buildSettings = {\n${lignes.join('\n')}\n\t\t\t};`;
});
if (n === 0) stop("Je ne trouve pas la cible montre dans le projet Xcode. Fais d'abord l'étape 1 du LISEZMOI.");
fs.writeFileSync(pbx, s);
console.log(`✓ Projet Xcode : ${n} réglage(s) de la cible montre mis à jour.`);
const id = (s.match(/PRODUCT_BUNDLE_IDENTIFIER = (fr\.fls\.teeline\.[A-Za-z.]*watch[A-Za-z.]*);/i) || [])[1];
console.log(`\nTout est prêt${id ? ' (identifiant de la montre : ' + id + ')' : ''}. Ouvre Xcode : npx cap open ios`);

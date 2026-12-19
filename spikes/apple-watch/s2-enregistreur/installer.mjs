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

// 3. Côté iPhone : le contrôleur du prototype (S1 + réception des fichiers).
const app = path.join(ios, 'App');
if (!fs.existsSync(path.join(app, 'TeeNatifPlugin.swift'))) stop("Le montage S1 est absent de ios/App/App (TeeNatifPlugin.swift). Dis-le à Claude.");
fs.copyFileSync(path.join(ici, 'App', 'MonControleur.swift'), path.join(app, 'MonControleur.swift'));
const plist = path.join(app, 'Info.plist');
let p = fs.readFileSync(plist, 'utf8');
for (const cle of ['UIFileSharingEnabled', 'LSSupportsOpeningDocumentsInPlace'])
  if (!p.includes(`<key>${cle}</key>`)) p = p.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${cle}</key>\n\t<true/>\n</dict>\n</plist>\n`);
fs.writeFileSync(plist, p);
console.log("✓ iPhone : réception des fichiers de la montre, visibles dans l'app Fichiers.");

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

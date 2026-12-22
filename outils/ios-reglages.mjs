// Réglages de l'app iPhone que Capacitor ne pose pas tout seul, écrits dans Info.plist : la phrase affichée quand l'iPhone
// demande l'accès à la position, la barre d'état en encre sur papier, l'écran toujours vertical, et les langues de l'app.
// Dans le projet Xcode : une app pour iPhone seulement. Ajouter l'iPad plus tard restera possible ; le retirer après la
// première mise en vente ne l'est pas (note QA1623 d'Apple). Un iPad peut quand même l'installer : elle s'y ouvre à la taille d'un iPhone.
//
// La phrase de la demande de position existe en deux langues : ios/App/App/fr.lproj et en.lproj/InfoPlist.strings (la changer là aussi).
// La déclaration de confidentialité pour Apple : ios/App/App/PrivacyInfo.xcprivacy.
//
// Les langues. L'app traduit elle-même ses écrans (beta/langue.js), d'après les langues du téléphone que son navigateur
// reçoit d'iOS. iOS, lui, doit savoir que l'app parle français et anglais (CFBundleLocalizations, note QA1828 d'Apple) :
// sans cela il la tient pour une app en anglais seul, et ce qu'il affiche lui-même dans l'app (les boutons de la demande
// de position, le menu Copier / Coller) reste en anglais sur un iPhone français. La ligne « Langue » de Réglages › Tee Line
// vient aussi de là. Non essayé sur un iPhone avant la fusion : à regarder à la première reconstruction.
// Une langue de plus dans l'app : l'ajouter à LANGUES, comme dans beta/langue.js.
import fs from 'node:fs';
import path from 'node:path';

const LANGUES = ['fr', 'en'];   // le français d'abord ; un téléphone ni français ni anglais reçoit l'anglais (CFBundleDevelopmentRegion)

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const plist = path.join(racine, 'ios', 'App', 'App', 'Info.plist');
if (!fs.existsSync(plist)) { console.log("Pas encore de projet iPhone : lancer d'abord « npx cap add ios »."); process.exit(0); }
let s = fs.readFileSync(plist, 'utf8');
// posée seulement si elle manque : un autre texte a pu être choisi
const siAbsent = {
  NSLocationWhenInUseUsageDescription: '<string>Tee Line utilise votre position pour mesurer les distances, noter vos coups et préparer les cartes des golfs proches.</string>',
  NSLocationTemporaryUsageDescriptionDictionary: '<dict>\n\t\t<key>Distances</key>\n\t\t<string>Tee Line a besoin de votre position exacte pour mesurer les distances sur le parcours.</string>\n\t</dict>',
};
// remis tels quels à chaque construction : le modèle de Capacitor met d'autres valeurs (barre d'état blanche en mode sombre, écran qui tourne)
const toujours = {
  UIStatusBarStyle: '<string>UIStatusBarStyleDarkContent</string>',
  UIViewControllerBasedStatusBarAppearance: '<false/>',
  // chiffrement : l'app n'utilise que le HTTPS du système (exempté) ; sans cette ligne, App Store Connect repose la question à chaque envoi
  ITSAppUsesNonExemptEncryption: '<false/>',
  UISupportedInterfaceOrientations: '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>',
};
let n = 0;
const ajouter = (cle, val) => { s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${cle}</key>\n\t${val}\n</dict>\n</plist>\n`); n++; };
for (const [cle, val] of Object.entries(siAbsent)) if (!s.includes(`<key>${cle}</key>`)) ajouter(cle, val);
for (const [cle, val] of Object.entries(toujours)) {
  const la = s.match(new RegExp(`<key>${cle}</key>\\s*(<true/>|<false/>|<string>[^<]*</string>|<array>[\\s\\S]*?</array>)`));
  if (!la) ajouter(cle, val);
  else if (la[1] !== val) { s = s.replace(la[0], `<key>${cle}</key>\n\t${val}`); n++; }
}
// les langues : la liste est remise telle qu'elle est écrite ici (une langue ajoutée plus tard y entre à la reconstruction suivante)
const langues = `<key>CFBundleLocalizations</key>\n\t<array>\n${LANGUES.map(l => `\t\t<string>${l}</string>`).join('\n')}\n\t</array>`;
const deja = /<key>CFBundleLocalizations<\/key>\s*<array>[\s\S]*?<\/array>/;
if (deja.test(s)) { if (s.match(deja)[0] !== langues) { s = s.replace(deja, langues); n++; } }
else { s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t${langues}\n</dict>\n</plist>\n`); n++; }
fs.writeFileSync(plist, s);
console.log(n ? `Info.plist : ${n} réglage(s) ajouté(s) ou mis à jour (langues de l'app : ${LANGUES.join(', ')}).` : 'Info.plist : déjà à jour.');

// iPhone seulement (la montre, « 4 », n'est pas touchée)
const projet = path.join(racine, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const p = fs.readFileSync(projet, 'utf8'), q = p.replace(/TARGETED_DEVICE_FAMILY = "1,2";/g, 'TARGETED_DEVICE_FAMILY = 1;');
if (q !== p) { fs.writeFileSync(projet, q); console.log('Projet Xcode : app pour iPhone seulement.'); }


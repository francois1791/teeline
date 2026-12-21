// Réglages de l'app iPhone que Capacitor ne pose pas tout seul, écrits dans Info.plist : la phrase affichée quand l'iPhone
// demande l'accès à la position, la barre d'état en encre sur papier, et les langues de l'app.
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
const cles = {
  NSLocationWhenInUseUsageDescription: '<string>Tee Line utilise votre position pendant la partie pour mesurer les distances et noter vos coups.</string>',
  UIStatusBarStyle: '<string>UIStatusBarStyleDarkContent</string>',
  UIViewControllerBasedStatusBarAppearance: '<false/>',
};
let n = 0;
for (const [cle, val] of Object.entries(cles)) {
  if (s.includes(`<key>${cle}</key>`)) continue;
  s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${cle}</key>\n\t${val}\n</dict>\n</plist>\n`);
  n++;
}
// les langues : la liste est remise telle qu'elle est écrite ici (une langue ajoutée plus tard y entre à la reconstruction suivante)
const langues = `<key>CFBundleLocalizations</key>\n\t<array>\n${LANGUES.map(l => `\t\t<string>${l}</string>`).join('\n')}\n\t</array>`;
const deja = /<key>CFBundleLocalizations<\/key>\s*<array>[\s\S]*?<\/array>/;
if (deja.test(s)) { if (s.match(deja)[0] !== langues) { s = s.replace(deja, langues); n++; } }
else { s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t${langues}\n</dict>\n</plist>\n`); n++; }
fs.writeFileSync(plist, s);
console.log(n ? `Info.plist : ${n} réglage(s) ajouté(s) ou mis à jour (langues de l'app : ${LANGUES.join(', ')}).` : 'Info.plist : déjà à jour.');


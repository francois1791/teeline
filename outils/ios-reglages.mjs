// Réglages de l'app iPhone que Capacitor ne pose pas tout seul, écrits dans Info.plist : la phrase affichée quand l'iPhone
// demande l'accès à la position, la barre d'état en encre sur papier, l'écran toujours vertical, et les langues de l'app.
// Dans le projet Xcode : une app pour iPhone seulement. Ajouter l'iPad plus tard restera possible ; le retirer après la
// première mise en vente ne l'est pas (note QA1623 d'Apple). Un iPad peut quand même l'installer : elle s'y ouvre à la taille d'un iPhone.
//
// La phrase de la demande de position existe dans chaque langue de l'app : ios/App/App/<code>.lproj/InfoPlist.strings (la changer là aussi).
// Les cinq langues sont inscrites dans le projet Xcode ; une langue de plus y serait inscrite ici, à la construction (fin du fichier).
// La déclaration de confidentialité pour Apple : ios/App/App/PrivacyInfo.xcprivacy.
//
// Les langues. L'app traduit elle-même ses écrans (beta/langue.js), d'après les langues du téléphone que son navigateur
// reçoit d'iOS. iOS, lui, doit savoir quelles langues l'app parle (CFBundleLocalizations, note QA1828 d'Apple) :
// sans cela il la tient pour une app en anglais seul, et ce qu'il affiche lui-même dans l'app (les boutons de la demande
// de position, le menu Copier / Coller) reste en anglais sur un iPhone français. La ligne « Langue » de Réglages › Tee Line
// vient aussi de là. Non essayé sur un iPhone avant la fusion : à regarder à la première reconstruction.
// Une langue de plus dans l'app : l'ajouter à LANGUES, comme dans beta/langue.js, et écrire sa phrase de position dans
// ios/App/App/<code>.lproj/InfoPlist.strings.
import fs from 'node:fs';
import path from 'node:path';

const LANGUES = ['fr', 'en', 'de', 'es', 'it'];   // le français d'abord ; un téléphone d'une autre langue reçoit l'anglais (CFBundleDevelopmentRegion)

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const plist = path.join(racine, 'ios', 'App', 'App', 'Info.plist');
if (!fs.existsSync(plist)) { console.log("Pas encore de projet iPhone : lancer d'abord « npx cap add ios »."); process.exit(0); }
let s = fs.readFileSync(plist, 'utf8');
// posée seulement si elle manque : un autre texte a pu être choisi. La seconde clé est réclamée par Apple parce que le module de position
// sait aussi demander la position « toujours » ; l'app ne le fait jamais, c'est donc la même phrase.
const PHRASE = '<string>Tee Line utilise ta position pour trouver les golfs proches, mesurer la distance au drapeau et noter l’endroit de tes coups.</string>';
const siAbsent = {
  NSLocationWhenInUseUsageDescription: PHRASE,
  NSLocationAlwaysAndWhenInUseUsageDescription: PHRASE,
  // « Enregistrer l'image » dans la feuille de partage de la carte de partie (Partage.swift) : sans cette phrase, iOS ferme l'app
  NSPhotoLibraryAddUsageDescription: '<string>Tee Line enregistre dans tes photos l’image de ta partie, quand tu le demandes.</string>',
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

// La phrase de la demande de position dans les langues venues après l'anglais. Chaque fichier <code>.lproj/InfoPlist.strings
// est inscrit dans le projet Xcode sur le modèle exact de la langue d'avant : une référence de fichier, une ligne dans le
// groupe InfoPlist.strings, la région connue. Sans cela, un iPhone allemand lit la phrase en français.
// Rien n'est écrit pour une langue si le modèle n'est pas trouvé tel quel ou si son identifiant est déjà pris : le projet
// reste alors comme il était, et la console le dit.
{
  const REF = c => `{isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = ${c}; path = ${c}.lproj/InfoPlist.strings; sourceTree = "<group>"; };`;
  const compte = (t, m) => t.split(m).length - 1;
  let x = fs.readFileSync(projet, 'utf8'), modele = 'en';   // la langue d'avant : l'anglais, puis chaque langue inscrite
  const faites = [], refus = [];
  for (const [i, c] of LANGUES.entries()) {
    if (c === 'fr' || c === 'en') continue;
    if (x.includes(`path = ${c}.lproj/InfoPlist.strings;`)) { modele = c; continue; }   // déjà inscrite
    if (!fs.existsSync(path.join(racine, 'ios', 'App', 'App', `${c}.lproj`, 'InfoPlist.strings'))) { refus.push(`${c} : pas de fichier ${c}.lproj/InfoPlist.strings`); continue; }
    const id = `7E11A1${String(i).padStart(2, '0')}2F00000100000001`;
    if (x.includes(id)) { refus.push(`${c} : identifiant ${id} déjà pris`); continue; }
    const L = x.split('\n');
    const de = (a, b) => s => s.split(a).join(b);
    // 1. la référence du fichier, sous celle de la langue d'avant
    const iRef = L.findIndex(l => l.endsWith(` /* ${modele} */ = ${REF(modele)}`));
    const idModele = iRef < 0 ? '' : L[iRef].trim().slice(0, 24);
    if (!/^[0-9A-F]{24}$/.test(idModele)) { refus.push(`${c} : la référence de « ${modele} » n'est pas dans le projet`); continue; }
    L.splice(iRef + 1, 0, [de(idModele, id), de(`/* ${modele} */`, `/* ${c} */`), de(`name = ${modele};`, `name = ${c};`), de(`path = ${modele}.lproj/`, `path = ${c}.lproj/`)].reduce((s, f) => f(s), L[iRef]));
    // 2. la ligne dans le groupe InfoPlist.strings, sous celle de la langue d'avant
    const iFils = L.findIndex(l => l.trim() === `${idModele} /* ${modele} */,`);
    if (iFils < 0) { refus.push(`${c} : « ${modele} » n'est pas dans le groupe InfoPlist.strings`); continue; }
    L.splice(iFils + 1, 0, de(`/* ${modele} */`, `/* ${c} */`)(de(idModele, id)(L[iFils])));
    // 3. la région connue du projet, avant « Base »
    const iReg = L.findIndex(l => l.trim() === 'knownRegions = (');
    const iFin = iReg < 0 ? -1 : L.findIndex((l, k) => k > iReg && l.trim() === ');');
    if (iFin < 0) { refus.push(`${c} : la liste des régions connues n'est pas dans le projet`); continue; }
    if (!L.slice(iReg + 1, iFin).some(l => l.trim() === `${c},`)) {
      const iBase = L.findIndex((l, k) => k > iReg && k < iFin && l.trim() === 'Base,');
      const ou = iBase < 0 ? iFin : iBase, retrait = (L[iReg + 1].match(/^\s*/) || [''])[0];
      L.splice(ou, 0, `${retrait}${c},`);
    }
    const y = L.join('\n');
    if (compte(y, id) !== 2 || compte(y, '{') !== compte(y, '}') || compte(y, '(') !== compte(y, ')')) { refus.push(`${c} : le projet ne se laisse pas modifier proprement`); continue; }
    x = y; modele = c; faites.push(c);
  }
  if (faites.length) { fs.writeFileSync(projet, x); console.log(`Projet Xcode : phrase de la demande de position inscrite pour ${faites.join(', ')}.`); }
  if (refus.length) console.log(`Projet Xcode : phrase de la demande de position NON inscrite (${refus.join(' ; ')}). Ces iPhone la liront en français.`);
}

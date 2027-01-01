// Contrôle d'annonce.json (le message « mets l'app à jour », voir beta/annonce.js). Une faute ici ne se verrait pas : l'app se tairait.
//   node outils/annonce.mjs
import fs from 'node:fs';
const LANGUES = ['fr', 'en', 'de', 'es', 'it'], faute = m => { console.error(`annonce.json : ${m}`); process.exitCode = 1; };
const lire = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let a = null;
try { a = JSON.parse(lire('annonce.json')); } catch (e) { faute(`illisible (${e.message})`); }
if (a) {
  const ici = +(/const C='golf-phare-v(\d+)'/.exec(lire('sw.js')) || [])[1];
  for (const k of Object.keys(a)) if (!['min', 'lien', 'textes'].includes(k)) faute(`« ${k} » inconnu`);
  if (!Number.isInteger(a.min) || a.min < 0) faute('« min » doit être un nombre entier (0 : personne n\'est prévenu)');
  else if (a.min > ici) faute(`« min » (${a.min}) dépasse la version du site (${ici}) : même une app neuve se croirait vieille`);
  if (a.min > 0 && !/^https:\/\/apps\.apple\.com\/\S+$/.test(a.lien)) faute('« lien » doit être l\'adresse de l\'app dans l\'App Store (https://apps.apple.com/…), sinon rien ne s\'affiche');
  const t = a.textes || {}, la = Object.keys(t);
  for (const l of la) if (!LANGUES.includes(l) || !Array.isArray(t[l]) || t[l].length !== 2 || !t[l].every(x => typeof x === 'string' && x.trim())) faute(`« textes.${l} » : il faut ["titre","texte"] dans une des langues ${LANGUES.join(', ')}`);
  if (la.length && la.length < LANGUES.length) faute(`textes écrits en ${la.join(', ')} seulement : les cinq langues, ou aucune`);
  if (!process.exitCode) console.log(a.min ? `annonce.json : les apps d'avant la v${a.min} verront le message.` : 'annonce.json : bon, personne n\'est prévenu.');
}

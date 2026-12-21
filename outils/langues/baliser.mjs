#!/usr/bin/env node
// Tee Line : pose les balises tt('…') autour des textes vus par le joueur, dans les fichiers de l'app (beta/).
//   node baliser.mjs                 dit ce qui changerait, sans rien écrire
//   node baliser.mjs --ecrire        écrit les fichiers
//   node baliser.mjs --app <dossier> travaille sur une autre copie de l'app
//   node baliser.mjs --rapport f.tsv garde la liste de tous les textes, balisés ou non (--tout : les chaînes techniques aussi)
//   node baliser.mjs --mots          range dans mots-techniques.txt les mots seuls d'aujourd'hui (après les avoir regardés)
// L'outil se rejoue : sur des fichiers déjà balisés il ne change rien. Voir LISEZMOI.md.
import fs from 'node:fs';
import path from 'node:path';
import { ATOME, ICI, RACINE, fichiersApp, morceaux, analyser, enfants, ligne, flux, unites, dansBalise, contexte, nature, enChaine, pourGabarit, chargerLangue, lireRetouches, textesFixes } from './commun.mjs';
import * as R from './reglages.mjs';

const argv = process.argv.slice(2);
const opt = n => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const APP = path.resolve(opt('--app') || path.join(RACINE, 'beta'));
const ECRIRE = argv.includes('--ecrire'), RAPPORT = opt('--rapport'), BAVARD = argv.includes('--tout'), MOTS = argv.includes('--mots');

// le français, rendu par le vrai langue.js de l'app : sert à prouver que chaque balise posée redonne exactement le texte d'avant
const L = chargerLangue(APP), FR = { tt: L.tt, ttc: L.ttc, ttn: L.ttn, ttcn: L.ttcn, TeeL: L.TeeL };
const PLURIEL = /\?\s*(['"`])(s|x|e|es|nt|ont|a|aux|al)?\1\s*:\s*(['"`])(s|x|e|es|nt|ont|a|aux|al)?\3/;
const LETTRE = /[A-Za-zÀ-ÖØ-öø-ÿŒœ]/;
const RETOUCHES = lireRetouches();

const rapport = [], comparaisons = [], erreurs = [], motsSeuls = new Map();
let nBalises = 0, nRetouches = 0, nFichiers = 0;

/* ---------- retouches à la main ---------- */
const compte = (s, x) => s.split(x).length - 1;
const ou = r => `retouches.txt, ligne ${r.ligne} (${r.fichier})`;
function essaiRetouche(r) {
  const e = r.essai; if (!e) return;
  const noms = Object.keys(e.avec), jeux = noms.reduce((acc, n) => acc.flatMap(j => e.avec[n].map(v => ({ ...j, [n]: v }))), [{}]);
  const prete = x => { for (const [de, en] of e.renomme) x = x.split(de).join(en); return e.gabarit ? '`' + x + '`' : x; };
  for (const j of jeux) {
    const f = code => new Function(...Object.keys(FR), ...noms, 'return (' + prete(code) + ');')(...Object.values(FR), ...noms.map(n => j[n]));
    let a, b;
    try { a = f(r.avant); b = f(r.apres); } catch (x) { erreurs.push(`${ou(r)} : l'essai ne tourne pas (${x.message})`); return; }
    if (a !== b) { erreurs.push(`${ou(r)} : le français change avec ${JSON.stringify(j)} : « ${a} » devient « ${b} »`); return; }
  }
}
function retoucher(nom, src) {
  for (const r of RETOUCHES.filter(r => r.fichier === nom)) {
    if (r.fois === '*') { const n = compte(src, r.avant); if (n) { src = src.split(r.avant).join(r.apres); nRetouches += n; } continue; }
    if (compte(src, r.apres) >= r.fois && (r.apres.includes(r.avant) || !src.includes(r.avant))) continue; // déjà posée
    const n = compte(src, r.avant);
    if (!n) { // ni l'« avant » ni l'« après » : la ligne a été réécrite depuis que la retouche a été posée
      r.perimee = true;
      erreurs.push(`${ou(r)} : le code de cette retouche a changé depuis qu'elle a été posée (ni son « avant » ni son « après » ne sont dans le fichier).\n      Elle écrivait : ${r.apres.slice(0, 160)}\n      Si la nouvelle ligne garde ce texte dans tt, ttn, ttc ou TeeL, retirer ce bloc de retouches.txt (ou y mettre le nouveau code).`);
      continue;
    }
    if (n !== r.fois) { r.perimee = true; erreurs.push(`${ou(r)} : « ${r.avant.slice(0, 70)} » se trouve ${n} fois dans le fichier, ${r.fois} attendue(s). Le code a changé : mettre la retouche à jour.`); continue; }
    essaiRetouche(r);
    src = src.split(r.avant).join(r.apres); nRetouches += r.fois;
  }
  return src;
}

/* ---------- passe automatique ---------- */
function baliserCode(nom, code, m, srcEntier) {
  const ast = analyser(code, m.module);
  const parent = new Map();
  (function lier(n) { for (const [c] of enfants(n)) { parent.set(c, n); lier(c); } })(ast);
  const pileDe = n => { const p = []; for (let x = n; x; x = parent.get(x)) p.unshift(x); return p; };
  const estTexte = n => (n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral';
  const estRacine = n => (estTexte(n) || (n.type === 'BinaryExpression' && n.operator === '+')) && !(parent.get(n)?.type === 'BinaryExpression' && parent.get(n).operator === '+');
  const lig = n => ligne(srcEntier, m.a + n.start);
  const note = (n, genre, cle, etat, plus = '') => rapport.push({ fichier: nom, ligne: lig(n), genre, cle, etat, plus });

  function rendre(n, o) { const e = []; voir(n, o, e); return appliquer(n.start, n.end, e); }
  function appliquer(a, b, edits) {
    let s = '', i = a;
    for (const [x, y, t] of edits.sort((p, q) => p[0] - q[0])) { s += code.slice(i, x) + t; i = y; }
    return s + code.slice(i, b);
  }
  function voir(x, o, edits) {
    if (o.tech) return;
    if (x.type === 'VariableDeclarator' && x.id.type === 'Identifier' && R.OBJETS_HORS_BALISES.includes(x.id.name)) return;
    if (x.type === 'FunctionDeclaration' && x.id && R.FONCTIONS_HORS_BALISES.includes(x.id.name)) return;
    if (estRacine(x)) {
      const r = traiter(x);
      if (r) {
        if (r.neuf != null) { edits.push([x.start, x.end, r.neuf]); return; }
        r.F.atomes.forEach((at, k) => voir(at, { tech: r.tech || r.zone?.[r.F.T.split(ATOME, k + 1).join(ATOME).length] === 1 }, edits));
        return;
      }
    }
    for (const [c] of enfants(x)) voir(c, o, edits);
  }
  function traiter(x) {
    const F = flux(x, code);
    if (!F) return null;
    if (F.illisible) { note(x, 'flux', code.slice(x.start, x.end).slice(0, 80), 'ILLISIBLE'); return { F }; }
    const ctx = contexte(pileDe(x));
    if (ctx === 'technique' || ctx === 'balise') return { F, tech: ctx === 'technique' };
    if (ctx === 'comparaison') { if (!F.atomes.length) comparaisons.push({ fichier: nom, ligne: lig(x), texte: F.T }); return { F, tech: true }; }
    const zone = dansBalise(F), T = F.T;
    const U = [];
    for (const u of unites(F)) {
      let cle = '', k = 0; const places = [];
      for (let j = u.a; j < u.b; j++) { if (T[j] === ATOME) { cle += '{' + (k++) + '}'; places.push(j); } else cle += T[j]; }
      const brute = T.slice(u.a, u.b).replaceAll(ATOME, '');
      const nat = nature(cle, F.html);
      const genre = (F.html ? 'html ' : '') + u.genre;
      // valeurs collées à un mot (pluriels, accords) : jamais à la machine
      const srcAt = j => { const at = F.atomes[F.M[j].at]; return code.slice(at.start, at.end); };
      let colle = '';
      for (const j of places) if (LETTRE.test(T[j - 1] || '') || LETTRE.test(T[j + 1] || '') || PLURIEL.test(srcAt(j))) colle = srcAt(j);
      if (!colle && T[u.b] === ATOME && LETTRE.test(T[u.b - 1]) && PLURIEL.test(srcAt(u.b))) colle = srcAt(u.b);
      if (nat === 'technique') { if (BAVARD) note(x, genre, cle, 'technique'); continue; }
      if (nat === 'mot') {
        if (colle) { note(x, genre, cle, 'VALEUR COLLÉE', colle.slice(0, 60)); continue; }
        if (/^[a-z]{2,}$/.test(brute)) { if (!motsSeuls.has(brute)) motsSeuls.set(brute, []); motsSeuls.get(brute).push(`${nom}:${lig(x)}`); }
        if (BAVARD) note(x, genre, cle, 'mot seul'); continue;
      }
      if (nat === 'nom') { note(x, genre, cle, 'nom propre'); continue; }
      if (nat === 'minuscules') { note(x, genre, cle, 'MINUSCULES', code.slice(Math.max(0, x.start - 60), x.end + 20).replace(/\s+/g, ' ')); continue; }
      if (/\{\d+\}|\{n\}/.test(brute)) { note(x, genre, cle, 'ACCOLADES'); continue; }
      if (/\n/.test(brute)) { note(x, genre, cle.replace(/\n/g, '⏎'), 'SUR PLUSIEURS LIGNES'); continue; }
      if (R.IGNORER.some(g => g.fichier === nom && g.cle === cle && (!g.extrait || code.slice(Math.max(0, x.start - 200), x.end + 200).includes(g.extrait)))) { note(x, genre, cle, 'ignoré'); continue; }
      if (colle) { note(x, genre, cle, 'VALEUR COLLÉE', colle.slice(0, 60)); continue; }
      U.push({ ...u, cle, places, genre });
    }
    if (!U.length) return { F, zone };
    // on réécrit le flux : `…${tt('clé', valeurs)}…`, ou tt('clé') s'il n'y a rien autour
    const construire = rendAtome => {
      const seul = U.length === 1 && U[0].a === 0 && U[0].b === T.length, par = new Map(U.map(u => [u.a, u]));
      let o = '', i = 0;
      while (i < T.length) {
        const u = par.get(i);
        if (u) { const appel = 'tt(' + enChaine(u.cle) + u.places.map(j => ',' + rendAtome(F.M[j].at, false)).join('') + ')'; if (seul) return appel; o += '${' + appel + '}'; i = u.b; continue; }
        if (T[i] === ATOME) { o += '${' + rendAtome(F.M[i].at, zone[i] === 1) + '}'; i++; continue; }
        let j = i, q = '';
        const vider = () => { if (q) { o += pourGabarit(q); q = ''; } };
        for (; j < T.length && T[j] !== ATOME && !par.has(j); j++) {
          const mm = F.M[j];
          if (mm.gabarit) { vider(); if (j === i || F.M[j - 1].b !== mm.b) o += code.slice(mm.a, mm.b); } else q += T[j];
        }
        vider(); i = j;
      }
      return '`' + o + '`';
    };
    const paren = at => at.type === 'SequenceExpression';
    const neuf = construire((k, tech) => { const at = F.atomes[k], s = rendre(at, { tech }); return paren(at) ? '(' + s + ')' : s; });
    // preuve : avec le tt du français, le texte produit est le même qu'avant
    const essai = construire(k => '__a[' + k + ']'), marques = F.atomes.map((_, k) => '\u27e6' + k + '\u27e7');
    let attendu = ''; for (let i = 0; i < T.length; i++) attendu += T[i] === ATOME ? marques[F.M[i].at] : T[i];
    let obtenu;
    try { obtenu = new Function('__a', 'tt', 'return (' + essai + ');')(marques, FR.tt); } catch (e) { obtenu = 'ERREUR ' + e.message; }
    if (obtenu !== attendu) { erreurs.push(`${nom}:${lig(x)} : la balise changerait le texte.\n   avant : ${JSON.stringify(attendu).slice(0, 300)}\n   après : ${JSON.stringify(obtenu).slice(0, 300)}`); return { F, zone }; }
    for (const u of U) { note(x, u.genre + (u.balises ? ' + balises' : ''), u.cle, 'balisé'); nBalises++; }
    return { F, neuf };
  }
  return rendre(ast, {});
}

/* ---------- les fichiers ---------- */
const fixes = new Set();
for (const nom of fichiersApp(APP)) {
  const p = path.join(APP, nom), avant = fs.readFileSync(p, 'utf8');
  let src = retoucher(nom, avant);
  for (const m of morceaux(nom, src).reverse()) src = src.slice(0, m.a) + baliserCode(nom, src.slice(m.a, m.b), m, src) + src.slice(m.b);
  try { for (const m of morceaux(nom, src)) analyser(src.slice(m.a, m.b), m.module); } catch (e) { erreurs.push(`${nom} : après balisage le fichier ne se lit plus (${e.message})`); continue; }
  for (const r of RETOUCHES.filter(r => r.fichier === nom && !r.perimee)) {
    if (r.fois === '*' ? src.includes(r.avant) : compte(src, r.apres) < r.fois) erreurs.push(`${ou(r)} : « ${r.apres.slice(0, 70)} » a été changée par la passe automatique. La retouche doit porter un code déjà balisé en entier, ou couvrir moins de texte.`);
  }
  if (nom.endsWith('.html')) for (const t of textesFixes(src)) fixes.add(t.cle);
  if (src !== avant) { nFichiers++; if (ECRIRE && !erreurs.length) fs.writeFileSync(p, src); }
}
for (const r of RETOUCHES) if (!fichiersApp(APP).includes(r.fichier)) erreurs.push(`${ou(r)} : ce fichier n'est pas un fichier de l'app`);
// un texte traduit ne doit pas être comparé tel quel ailleurs dans le code
const cles = new Set([...rapport.filter(r => r.etat === 'balisé').map(r => r.cle), ...fixes]);
for (const c of comparaisons) if (cles.has(c.texte.trim()) && !R.COMPARAISONS_TECHNIQUES.includes(c.texte.trim())) erreurs.push(`${c.fichier}:${c.ligne} : le code compare une valeur à « ${c.texte} », qui est un texte traduit. Écrire tt('${c.texte}') des deux côtés (retouches.txt), ou, si c'est une valeur technique, l'ajouter à COMPARAISONS_TECHNIQUES (reglages.mjs).`);

if (RAPPORT) fs.writeFileSync(RAPPORT, 'fichier\tligne\tgenre\tétat\tclé\tnote\n' + rapport.map(r => [r.fichier, r.ligne, r.genre, r.etat, r.cle.replace(/\t/g, ' '), r.plus].join('\t')).join('\n') + '\n');
const parEtat = {}; for (const r of rapport) if (r.etat !== 'technique' && r.etat !== 'mot seul') parEtat[r.etat] = (parEtat[r.etat] || 0) + 1;
const fait = ECRIRE && !erreurs.length;
console.log(`${nBalises} balises et ${nRetouches} retouches ${fait ? 'posées' : 'à poser'} dans ${nFichiers} fichier(s).` + (nBalises + nRetouches ? '' : ' Tout est déjà balisé.'), JSON.stringify(parEtat));
const aVoir = rapport.filter(r => /^[A-ZÉ ]+$/.test(r.etat));
if (aVoir.length) { console.log(`\nÀ régler à la main (${aVoir.length}) : écrire tt, ttn ou ttc dans le code (règles dans LISEZMOI.md) :`); for (const r of aVoir) console.log(`  ${r.fichier}:${r.ligne}  ${r.etat}  « ${r.cle.slice(0, 90)} »  ${r.plus}`); }
// mots seuls en minuscules : on ne signale que ceux qui n'ont jamais été regardés
const FICHE = path.join(ICI, 'mots-techniques.txt');
const connus = new Set(fs.existsSync(FICHE) ? fs.readFileSync(FICHE, 'utf8').split('\n').filter(l => l && !l.startsWith('#')) : []);
const neufs = [...motsSeuls.keys()].filter(w => !connus.has(w)).sort();
if (MOTS) {
  fs.writeFileSync(FICHE, "# Mots seuls en minuscules que l'outil a vus dans le code et qu'on a regardés : ce sont des valeurs techniques, pas des textes.\n# Un mot nouveau est signalé par baliser.mjs. S'il est affiché au joueur : une retouche (retouches.txt). Sinon : node baliser.mjs --mots\n" + [...new Set([...connus, ...motsSeuls.keys()])].sort().join('\n') + '\n');
  console.log(`\nmots-techniques.txt : ${neufs.length} mot(s) ajouté(s).`);
} else if (neufs.length) {
  console.log(`\nMots seuls jamais regardés (${neufs.length}). Affiché au joueur : l'écrire dans tt('…') à la main. Technique : node baliser.mjs --mots`);
  for (const w of neufs) console.log(`  ${w}  ${motsSeuls.get(w).slice(0, 4).join(' ')}`);
}
if (erreurs.length) { console.error(`\n${erreurs.length} erreur(s) : rien n'est écrit.`); for (const e of erreurs) console.error('  ' + e); process.exit(1); }

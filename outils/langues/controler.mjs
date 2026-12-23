#!/usr/bin/env node
// Tee Line : contrôle une langue (beta/langues/<code>.js) contre les textes de l'app.
//   node controler.mjs                 contrôle toutes les langues ; sort en erreur s'il manque une traduction ou si l'une est cassée
//   node controler.mjs --langue en     une seule langue
//   node controler.mjs --manquants     écrit les lignes à coller dans le fichier de la langue pour les textes sans traduction
//   node controler.mjs --notes         montre la traduction des notes de chaque parcours (« Sources »)
//   node controler.mjs --longs         montre les traductions nettement plus longues que le français (à regarder sur les planches)
//   node controler.mjs --app <dossier> travaille sur une autre copie de l'app
// Le contrôle charge le vrai beta/langue.js : ce qu'il vérifie est ce que l'app exécute.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RACINE, chargerLangue, enChaine } from './commun.mjs';
import { recenser } from './recenser.mjs';

const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; }, a = n => argv.includes(n);
const APP = path.resolve(opt('--app') || path.join(RACINE, 'beta'));

// règles d'écriture par langue (typographie)
// un nombre à point suivi d'une unité (« 0.5 m ») ; « CC BY 4.0 » et « v3.0 » n'en sont pas
const POINT = /\d\.\d+ ?(m|km|yd|mi|%)(?![\w-])/;
const REGLES = {
  en: [
    [/['"]/, `apostrophe ou guillemet droit : écrire ’ “ ”`],
    [/[«»]/, `guillemets français « » : écrire “ ”`],
    [/[ \u00a0\u202f][:;?!%]/, `espace avant : ; ? ! ou % (habitude française)`],
    [/\d,\d(?!\d{2}\b)/, `virgule décimale : écrire un point (0.5)`],
  ],
  de: [
    [/['"]/, `apostrophe ou guillemet droit : écrire ’ „ “`],
    [/[«»”]/, `guillemets d'une autre langue : écrire „ “`],
    [/[ \u00a0\u202f][:;?!]/, `espace avant : ; ? ou ! (habitude française)`],
    [POINT, `point décimal : écrire une virgule (0,5 m)`],
  ],
  es: [
    [/['"]/, `apostrophe ou guillemet droit : écrire ’ « »`],
    [/[“”„]/, `guillemets d'une autre langue : écrire « »`],
    [/« | »/, `espace à l'intérieur des guillemets : écrire «mot»`],
    [/[ \u00a0\u202f][:;?!]/, `espace avant : ; ? ou ! (habitude française)`],
    [/^(?![^]*¿)[^]*\?/, `question sans ¿ au début`],
    [/^(?![^]*¡)[^]*!/, `exclamation sans ¡ au début`],
    [POINT, `point décimal : écrire une virgule (0,5 m)`],
  ],
  it: [
    [/['"]/, `apostrophe ou guillemet droit : écrire ’ « »`],
    [/[“”„]/, `guillemets d'une autre langue : écrire « »`],
    [/« | »/, `espace à l'intérieur des guillemets : écrire «parola»`],
    [/[ \u00a0\u202f][:;?!]/, `espace avant : ; ? ou ! (habitude française)`],
    [POINT, `point décimal : écrire une virgule (0,5 m)`],
  ],
};
// l'allemand met une majuscule à tous les noms : « coup » → « Schlag » n'est pas un écart
const NOMS_EN_MAJUSCULE = new Set(['de']);
const sansBalises = s => s.replace(/<[^>]*>/g, '');
const balises = s => (s.match(/<[^>]*>/g) || []).sort().join('');
const cases = s => [...new Set((s.match(/\{(\d+)\^?\}/g) || []).map(x => +x.replace(/\D/g, '')))].sort((x, y) => x - y);
const lettres = s => sansBalises(s).replace(/\{[^}]*\}/g, '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿŒœ]/g, '');
const premier = s => { const c = sansBalises(s).trim()[0] || ''; return /[A-Za-zÀ-ÖØ-öø-ÿŒœ]/.test(c) ? c : ''; };
const fin = s => { const m = /(\.\.\.|[.…?!:])$/.exec(sansBalises(s).trim()); return m ? (m[1] === '...' ? '…' : m[1]) : ''; };

// Les notes des parcours passées par un motif : les mêmes coupes que beta/langue.js (phrases, motifs, morceaux). Un mot en minuscules
// qu'un motif a pris et que « mots » ne connaît pas sort tel quel dans la traduction : presque toujours du français resté là.
const phrasesNote = s => { const p = s.split(/\. (?=[A-ZÀ-Ý])/); return p.map((x, i) => i < p.length - 1 ? x + '.' : x); };
function motsRestes(phrase, T, N) {
  if (typeof T[phrase] === 'string') return [];
  const echap = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), m = N.mots || {};
  const su = x => typeof m[x] === 'string' || (x && x[0] !== x[0].toLowerCase() && typeof m[x[0].toLowerCase() + x.slice(1)] === 'string');
  for (const [fr] of N.motifs || []) {
    const g = new RegExp('^' + fr.split(/\{\d+\}/).map(echap).join('(.+?)') + '$').exec(phrase);
    if (!g) continue;
    const r = [];
    for (const gr of g.slice(1)) for (const x of gr.split(/, | et /)) {
      if (su(x) || /^(\d{1,2}|1er) (\S+) (\d{4})$/.test(x)) continue;
      for (const y of x.split(' ')) if (!su(y) && /^[a-zà-öø-ÿœ’']{2,}$/.test(y)) r.push(y);
    }
    return [...new Set(r)];
  }
  return [];
}

function controler(code, R) {
  const E = [], A = [], I = [];   // erreurs, avertissements, informations
  const L = chargerLangue(APP, code), D = L.__dico;
  if (!D) return { E: [`langues/${code}.js n'appelle pas TeeL.dico('${code}', {…}) : rien n'est chargé`], A, I };
  if (D.code !== code) E.push(`langues/${code}.js se déclare « ${D.code} » : le code doit être celui du nom du fichier`);
  if (L.TeeL.langue !== code) E.push(`langue.js ne connaît pas la langue « ${code} » : l'ajouter à LANGUES dans beta/langue.js`);
  const T = D.textes, N = D.notes || {}, lieux = N.lieux || {}, regles = REGLES[code] || [], connus = new Set(), vus = new Set(N.vus || []);
  // un avertissement se tait quand la clé est dans la liste « vus » du fichier de la langue (écart voulu, déjà regardé)
  const av = (cle, quoi) => { if (!vus.has(cle)) A.push(`« ${cle} » : ${quoi}. Si c'est voulu, ajouter la clé à « vus » dans langues/${code}.js`); };
  const ecrit = (cle, fr, s, pluriel) => {
    if (typeof s !== 'string') { E.push(`« ${cle} » : la traduction doit être un texte`); return; }
    if (s !== s.trim() || !s) E.push(`« ${cle} » : traduction vide, ou avec un espace au début ou à la fin`);
    if (s.includes('|') && !fr.includes('|')) E.push(`« ${cle} » : une barre « | » dans « ${s} » (le sens écrit après la barre de la clé ne se recopie pas dans la traduction)`);
    const cf = cases(fr), cs = cases(s);
    for (const k of cs) if (!cf.includes(k)) E.push(`« ${cle} » : la traduction utilise {${k}}, que le texte français n'a pas`);
    for (const k of cf) if (!cs.includes(k)) av(cle, `la valeur {${k}} n'apparaît pas dans « ${s} »`);
    if (/\{n\}/.test(s) && !pluriel) E.push(`« ${cle} » : {n} ne sert que dans un texte accordé avec un nombre`);
    if (/\{(?!\d+\^?\}|n\})/.test(s)) E.push(`« ${cle} » : accolade mal écrite dans « ${s} »`);
    if (balises(fr) !== balises(s)) E.push(`« ${cle} » : les balises ne sont pas les mêmes (${balises(fr) || 'aucune'} en français, ${balises(s) || 'aucune'} dans la traduction)`);
    for (const [re, quoi] of regles) if (re.test(sansBalises(s))) E.push(`« ${cle} » : ${quoi} dans « ${s} »`);
    const lf = lettres(fr), ls = lettres(s), d1 = premier(fr), d2 = premier(s);
    if (lf.length > 1 && ls.length > 1 && lf === lf.toUpperCase() && ls !== ls.toUpperCase()) E.push(`« ${cle} » : le français est en capitales, pas « ${s} »`);
    // majuscule au début : comparée seulement quand les deux textes commencent par une lettre
    else if (d1 && d2 && (d1 === d1.toUpperCase()) !== (d2 === d2.toUpperCase()) && !(NOMS_EN_MAJUSCULE.has(code) && d2 === d2.toUpperCase())) av(cle, `majuscule au début d'un côté seulement (« ${s} »)`);
    if (fin(fr) !== fin(s)) av(cle, `la ponctuation finale change (« ${s} »)`);
    const nf = sansBalises(fr).length, ns = sansBalises(s).length;
    if (ns > nf * 1.3 && ns - nf > 6) I.push([ns - nf, `${String(nf).padStart(3)} → ${String(ns).padStart(3)}  ${fr}  →  ${s}`]);
  };
  for (const t of R.textes) {
    if (t.genre === 'nom') continue;   // nom de lieu : traduit seulement s'il est dans la liste « lieux » (contrôlée plus bas)
    if (t.genre === 'note') { if (typeof T[t.cle] === 'string') { connus.add(t.cle); ecrit(t.cle, t.cle, T[t.cle], false); } continue; }
    connus.add(t.cle);
    const v = T[t.cle];
    if (v == null) { E.push({ manque: t }); continue; }
    if (t.genre === 'pluriel') {
      const formes = Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : null;
      if (!formes) { E.push(`« ${t.cle} » : texte accordé avec un nombre, la traduction s'écrit [un, plusieurs]`); continue; }
      if (Array.isArray(v) ? v.length < 2 : typeof v.other !== 'string') E.push(`« ${t.cle} » : il faut au moins deux formes [un, plusieurs] (ou la forme « other »)`);
      formes.forEach((s, i) => ecrit(t.cle, t.fr[Math.min(i, 1)], s, true));
    } else if (typeof v !== 'string') E.push(`« ${t.cle} » : un seul texte attendu, pas une liste`);
    else ecrit(t.cle, t.fr[0], v, false);
  }
  for (const k of Object.keys(T)) if (!connus.has(k)) A.push(`« ${k} » : traduction sans texte dans l'app (le texte français a changé ou n'existe plus) : à retirer ou à remettre sous sa nouvelle clé`);
  // noms de lieux : un nom, pas un texte de l'app (il aurait sa place plus haut)
  for (const [k, s] of Object.entries(lieux)) {
    if (typeof s !== 'string' || !s.trim() || s !== s.trim()) E.push(`lieu « ${k} » : la traduction doit être un nom, sans espace au début ni à la fin`);
    else for (const [re, quoi] of regles) if (re.test(s)) E.push(`lieu « ${k} » : ${quoi} dans « ${s} »`);
    if (typeof T[k] === 'string') A.push(`« ${k} » est à la fois un texte et un nom de lieu : vérifier que les deux traductions vont ensemble`);
  }
  // motifs et mots des notes
  for (const [fr, s] of N.motifs || []) {
    const cf = (fr.match(/\{\d+\}/g) || []).map(x => +x.slice(1, -1));
    if (cf.some((k, i) => k !== i)) E.push(`motif « ${fr} » : les trous doivent se suivre dans l'ordre {0}, {1}…`);
    for (const k of cases(s)) if (!cf.includes(k)) E.push(`motif « ${fr} » : la traduction utilise {${k}}, que le motif n'a pas`);
    for (const k of cf) if (!cases(s).includes(k)) E.push(`motif « ${fr} » : le trou {${k}} manque dans la traduction`);
    for (const [re, quoi] of regles) if (re.test(s)) E.push(`motif « ${fr} » : ${quoi} dans « ${s} »`);
  }
  for (const [k, s] of Object.entries(N.mots || {})) for (const [re, quoi] of regles) if (re.test(s)) E.push(`mot « ${k} » : ${quoi} dans « ${s} »`);
  // les notes de chaque parcours, traduites par le vrai code
  const notes = [], restes = new Set();
  for (const [id, c] of Object.entries(R.parcours)) for (const n of c.notes || []) {
    const avant = new Set(L.TeeL.manques), s = L.TeeL.note(n), manque = [...L.TeeL.manques].filter(x => !avant.has(x));
    for (const m of manque) E.push({ note: m, id });
    for (const [re, quoi] of regles) if (!manque.length && re.test(s)) E.push(`note de ${id} : ${quoi} dans « ${s} »`);
    // un motif qui a pris plus qu'une liste de mots connus : le français passe tel quel (« les bleus argentés »)
    if (typeof T[n] !== 'string') for (const ph of phrasesNote(n)) for (const mot of motsRestes(ph, T, N)) {
      const k = mot + '|' + ph; if (restes.has(k)) continue; restes.add(k);
      E.push(`note de ${id} : « ${mot} » reste en français dans « ${L.TeeL.note(ph)} ». Écrire la phrase entière dans le fichier de langue (« ${ph} »), ou ajouter le mot à « mots ».`);
    }
    notes.push([id, n, s]);
  }
  return { E, A, I, notes, n: R.textes.filter(t => t.genre !== 'note' && t.genre !== 'nom').length, T };
}

const R = recenser(APP);
let echec = false;
if (R.erreurs.length) { echec = true; console.error(`${R.erreurs.length} erreur(s) dans les textes de l'app :`); for (const e of R.erreurs) console.error('  ' + e); }
const dir = path.join(APP, 'langues');
const codes = opt('--langue') ? [opt('--langue')] : fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^[a-z-]+\.js$/i.test(f)).map(f => f.slice(0, -3)).sort() : [];
if (!codes.length) console.log(`Aucune langue dans ${path.relative(RACINE, dir)}/ : rien à contrôler.`);
for (const code of codes) {
  const { E, A, I, notes, n } = controler(code, R);
  const manques = E.filter(e => e.manque), sansNote = E.filter(e => e.note), autres = E.filter(e => typeof e === 'string');
  console.log(`\n== ${code} : ${n} textes, ${notes ? notes.length : 0} notes de parcours`);
  if (manques.length) {
    console.log(`  ${manques.length} texte(s) sans traduction${a('--manquants') ? ' — lignes à coller dans langues/' + code + '.js, traduction à écrire à droite :' : ' (détail : --manquants) :'}`);
    for (const { manque: t } of manques) console.log(a('--manquants') ? `${enChaine(t.cle)}: ${t.genre === 'pluriel' ? "['', '']" : "''"},   // ${t.lieux[0]}` : `    ${t.cle}   (${t.lieux[0]})`);
  }
  if (sansNote.length) { console.log(`  ${sansNote.length} phrase(s) de note sans traduction (à ajouter telles quelles, ou par un motif) :`); for (const e of sansNote) console.log(a('--manquants') ? `${enChaine(e.note)}: '',   // parcours ${e.id}` : `    [${e.id}] ${e.note}`); }
  if (autres.length) { console.log(`  ${autres.length} erreur(s) :`); for (const e of autres) console.log('    ' + e); }
  if (A.length) { console.log(`  ${A.length} point(s) à regarder (n'empêchent rien) :`); for (const x of A) console.log('    ' + x); }
  if (a('--longs') && I.length) { console.log(`  ${I.length} traduction(s) nettement plus longue(s) que le français (lettres : français → traduction) :`); for (const [, x] of I.sort((x, y) => y[0] - x[0])) console.log('    ' + x); }
  if (a('--notes') && notes) for (const [id, fr, s] of notes) console.log(`  [${id}] ${fr}\n      → ${s}`);
  if (E.length) echec = true; else console.log(`  Tout est traduit${A.length ? '' : ', rien à signaler'}.`);
}
// Les quatre pages d'information ont leur outil (outils/pages/pages_info.py, anglais dans pages_en.py) : il dit si les
// pages sont à refaire et si leur traduction suit. On le lance ici pour qu'un seul contrôle couvre tout ce qui se lit.
const PAGES = path.join(APP, '..', 'outils', 'pages', 'pages_info.py');
if (!opt('--langue') && fs.existsSync(PAGES)) {
  const r = spawnSync('python3', [PAGES, '--controle'], { encoding: 'utf8' });
  console.log(`\n== pages d'information`);
  if (r.error) console.log('  python3 introuvable : contrôle des pages sauté.');
  else { console.log('  ' + `${r.stdout}${r.stderr}`.trim().replace(/\n/g, '\n  ')); if (r.status) echec = true; }
}
process.exit(echec ? 1 : 0);

#!/usr/bin/env node
// Tee Line : recense tous les textes que l'app peut afficher, là où ils sont écrits.
//   node recenser.mjs                    résumé à l'écran
//   node recenser.mjs --tsv textes.tsv   la liste complète (une ligne par texte différent)
//   node recenser.mjs --app <dossier>    travaille sur une autre copie de l'app
// Quatre sources : les appels tt / ttn / ttc / ttcn du JavaScript, les balises fixes de index.html, le texte posé par le CSS,
// et la table des parcours (noms de lieux, notes des sources). controler.mjs s'appuie sur ce recensement.
import fs from 'node:fs';
import path from 'node:path';
import { RACINE, CLES, FONCTIONS, fichiersApp, morceaux, analyser, enfants, ligne, textesFixes } from './commun.mjs';
import * as R from './reglages.mjs';

// la clé du dictionnaire : « texte », « texte|sens », « un|plusieurs », « un|plusieurs|sens »
const cleDe = (f, a) => f === 'tt' ? a[0] : f === 'ttc' ? a[1] + '|' + a[0] : f === 'ttn' ? a[1] + '|' + a[2] : a[2] + '|' + a[3] + '|' + a[0];
const cases = s => [...new Set((s.match(/\{\d+\}/g) || []).map(x => +x.slice(1, -1)))].sort((a, b) => a - b);

export function recenser(APP) {
  const T = new Map(), erreurs = [];   // clé → { cle, genre, fr:[formes], sens, lieux:[], valeurs, fixe, js }
  const mettre = (cle, genre, fr, sens, lieu, plus = {}) => {
    let t = T.get(cle); if (!t) T.set(cle, t = { cle, genre, fr, sens: sens || '', lieux: [], ...plus });
    if (t.genre !== genre && !(genre === 'note' || t.genre === 'note')) erreurs.push(`${lieu} : « ${cle} » sert à la fois de ${t.genre} et de ${genre}`);
    t.lieux.push(lieu); Object.assign(t, plus, { valeurs: Math.max(t.valeurs || 0, plus.valeurs || 0) });
    return t;
  };
  const chaine = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : n && n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null;

  /* 1 · le JavaScript : fichiers de l'app, scripts de la page, et langue.js lui-même */
  for (const nom of [...fichiersApp(APP), 'langue.js']) {
    const src = fs.readFileSync(path.join(APP, nom), 'utf8');
    for (const m of morceaux(nom, src)) {
      (function voir(n) {
        if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && FONCTIONS.includes(n.callee.name)) {
          const f = n.callee.name, lieu = `${nom}:${ligne(src, m.a + n.start)}`, a = n.arguments.map(chaine);
          if (CLES[f].some(i => a[i] == null)) erreurs.push(`${lieu} : ${f}(…) doit recevoir son texte écrit en clair entre guillemets, pas une variable ni un calcul`);
          else {
            const pluriel = f === 'ttn' || f === 'ttcn', fr = pluriel ? [a[CLES[f].at(-2)], a[CLES[f].at(-1)]] : [a[CLES[f].at(-1)]];
            const valeurs = n.arguments.length - (f === 'tt' ? 1 : f === 'ttc' ? 2 : f === 'ttn' ? 3 : 4);
            const t = mettre(cleDe(f, a), pluriel ? 'pluriel' : 'texte', fr, f === 'ttc' || f === 'ttcn' ? a[0] : '', lieu, { valeurs, js: true });
            for (const s of fr) {
              const c = cases(s);
              if (c.some((k, i) => k !== i)) erreurs.push(`${lieu} : dans « ${s} » les cases doivent se suivre : {0}, {1}…`);
              if (c.length > valeurs) erreurs.push(`${lieu} : « ${s} » a ${c.length} case(s) pour ${valeurs} valeur(s)`);
              if (!pluriel && /\{n\}/.test(s)) erreurs.push(`${lieu} : {n} ne sert que dans ttn / ttcn`);
            }
            if (pluriel && cases(fr[0]).join() !== cases(fr[1]).join()) erreurs.push(`${lieu} : le singulier et le pluriel n'ont pas les mêmes cases`);
            t.cases = Math.max(t.cases || 0, ...fr.map(s => cases(s).length));
          }
        }
        for (const [c] of enfants(n)) voir(c);
      })(analyser(src.slice(m.a, m.b), m.module));
    }
  }

  /* 2 · les balises fixes et le CSS de la page */
  const page = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  for (const t of textesFixes(page)) {
    const lieu = `index.html:${t.ligne}`;
    if (t.coupee && !R.DECOR.has(t.texte)) erreurs.push(`${lieu} : la phrase « ${t.texte} » est coupée par une balise dans le HTML fixe. L'écrire d'un seul tenant, ou la poser depuis le JavaScript avec tt().`);
    mettre(t.cle, 'texte', [t.texte], t.contexte, lieu + ' (' + t.genre + ')', { fixe: true });
  }
  if (/content\s*:\s*["'][^"']*[A-Za-zÀ-ÿ]{2}/.test(fichiersApp(APP).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(APP, f), 'utf8')).join('\n')))
    erreurs.push(`un fichier .js pose un texte par le CSS (content:"…") : la langue ne le voit pas. Le mettre dans le <style> de index.html, ou dans une balise.`);

  /* 3 · la table des parcours : lue sans l'exécuter. Ses notes sont découpées comme le fait TeeL.note ; ses noms de lieux
     (zone, et pays ou région quand le parcours les donne) ne se traduisent que s'ils sont dans la liste « lieux » de la langue */
  const a = page.indexOf('const COURSES={'), b = page.indexOf('\n};', a);
  let COURSES = {};
  if (a < 0 || b < 0) erreurs.push(`index.html : table COURSES introuvable`);
  else COURSES = new Function(page.slice(a, b + 3) + ';return COURSES;')();
  const phrases = s => { const p = s.split(/\. (?=[A-ZÀ-Ý])/); return p.map((x, i) => (i < p.length - 1 ? x + '.' : x)); };
  for (const [id, c] of Object.entries(COURSES)) {
    for (const k of ['zone', 'region', 'pays']) if (c[k]) mettre(c[k], 'nom', [c[k]], '', `parcours ${id} (${k})`, { parcours: true });   // nom propre : traduit seulement s'il change (« Île Maurice »)
    for (const n of c.notes || []) for (const p of phrases(n)) mettre(p, 'note', [p], '', `parcours ${id} (note)`, { parcours: true });
  }
  return { textes: [...T.values()], erreurs, parcours: COURSES };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
  const APP = path.resolve(opt('--app') || path.join(RACINE, 'beta'));
  const { textes, erreurs, parcours } = recenser(APP);
  const mots = s => (s.replace(/<[^>]*>/g, ' ').replace(/\{\d+\}|\{n\}/g, ' ').match(/[A-Za-zÀ-ÖØ-öø-ÿŒœ0-9]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿŒœ]+)*/g) || []).length;
  const n = g => textes.filter(t => t.genre === g).length, m = g => textes.filter(t => t.genre === g).reduce((x, t) => x + mots(t.fr.join(' ')), 0);
  console.log(`${textes.length} textes différents : ${n('texte')} textes (${m('texte')} mots), ${n('pluriel')} accords avec un nombre (${m('pluriel')} mots), ${n('note')} phrases des notes de ${Object.keys(parcours).length} parcours (${m('note')} mots).`);
  console.log(`${textes.filter(t => t.js).length} viennent du JavaScript, ${textes.filter(t => t.fixe).length} des balises fixes de la page (dont ${textes.filter(t => t.fixe && t.js).length} aussi dans le JavaScript).`);
  if (opt('--tsv')) fs.writeFileSync(opt('--tsv'), 'genre\tclé\tsens\tfois\tlieux\n' + textes.map(t => [t.genre, t.cle.replace(/\t/g, ' '), t.sens, t.lieux.length, t.lieux.slice(0, 6).join(' ')].join('\t')).join('\n') + '\n');
  if (erreurs.length) { console.error(`\n${erreurs.length} erreur(s) :`); for (const e of erreurs) console.error('  ' + e); process.exit(1); }
}

// La liste des golfs, catalogue.json : ce que l'app télécharge pour montrer un golf sans nouvelle version (beta/catalogue.js).
//   node outils/catalogue.mjs                    la met au propre : empreintes, tailles, traductions, noms pour la recherche, date. À lancer après
//                                                tout ajout ou changement d'un parcours (brancher.py le fait), et après une traduction de ses notes
//   node outils/catalogue.mjs --controle         ne change rien ; échoue si quelque chose empêcherait un joueur de voir ou d'ouvrir un golf
//   node outils/catalogue.mjs --controle --avant <commit>
//                                                compare aussi avec la liste en ligne : aucun golf perdu, date plus récente
// Le contrôle passe sur chaque PR et juste avant l'envoi chez OVH : une liste qui échoue n'est pas envoyée.
// Retirer un golf exprès : écrire [retrait] dans le message d'un commit.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const R = path.dirname(path.dirname(new URL(import.meta.url).pathname)) + '/', F = R + 'catalogue.json';
const argv = process.argv.slice(2), controle = argv.includes('--controle'), avant = argv.includes('--avant') ? argv[argv.indexOf('--avant') + 1] : '';
const LANGUES = ['en', 'de', 'es', 'it'], CARTE = ['relief.bin', 'contours.json', 'canopy_vec.json', 'ao.png', 'labels.json', 'bunkers.json', 'hachures.json', 'trace.json'];
const lis = f => fs.readFileSync(R + f, 'utf8');

// le vrai code de l'app, sans navigateur : la vérification de catalogue.js et la traduction de langue.js
globalThis.window = {}; globalThis.location = { href: 'https://teeline.eu/app.html' };
const { bon, lire } = await import(R + 'beta/catalogue.js');
function langue(code, sans) { // sans : le dictionnaire d'une app plus ancienne, qui ne connaît aucune note
  let d; const c = vm.createContext({ console, URLSearchParams, Intl, location: { search: '?langue=' + code }, localStorage: { getItem: () => code, setItem() {}, removeItem() {} }, navigator: { languages: [code] },
    document: { readyState: 'complete', documentElement: {} } }); c.window = c;
  vm.runInContext(lis('beta/langue.js'), c); const dico = c.TeeL.dico; c.TeeL.dico = (k, t, n) => { d = { textes: t, notes: n }; if (!sans) dico(k, t, n); };
  vm.runInContext(lis(`beta/langues/${code}.js`), c); if (sans) dico(code, {}, {}); return { T: c.TeeL, d }; }
const phrases = s => { const p = s.split(/\. (?=[A-ZÀ-Ý])/); return p.map((x, i) => i < p.length - 1 ? x + '.' : x); }; // la coupe de langue.js

const brut = fs.readFileSync(F, 'utf8'), C = JSON.parse(brut), P = C.parcours;
function empreinte(c) { const h = crypto.createHash('sha1'); for (const f of [c.file, ...fs.readdirSync(R + c.lidar).sort().map(x => c.lidar + x)]) { h.update(path.basename(f)); h.update(fs.readFileSync(R + f)); } return h.digest('hex').slice(0, 12); }
function traductions() { const notes = new Set(Object.values(P).flatMap(c => c.notes)), ph = new Set([...notes].flatMap(n => [n, ...phrases(n)])), noms = new Set(Object.values(P).flatMap(c => [c.sub.split(' · ')[0], c.zone, c.region, c.pays]).filter(Boolean)), O = {};
  for (const l of LANGUES) { const { d } = langue(l), N = d.notes; O[l] = { textes: Object.fromEntries(Object.entries(d.textes).filter(([k]) => ph.has(k))), motifs: N.motifs || [], mots: N.mots || {}, lieux: Object.fromEntries(Object.entries(N.lieux || {}).filter(([k]) => noms.has(k))), ...(N.date ? { date: N.date } : {}) }; }
  return O; }
/* les noms des villes, régions et pays dans les autres langues de l'app : la recherche trouve « london » ou « wales » quand l'app est en français */
const EN_PLUS = { Eurasburg: 'munich munchen', Iffeldorf: 'munich munchen' }, VIDES = ['del', 'dell']; // des lieux sans nom étranger, mais qu'on cherche par la grande ville voisine
const plat = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-'’.]/g, ' ').toLowerCase().replace(/[øłđ]/g, c => ({ ø: 'o', ł: 'l', đ: 'd' })[c]);
function ailleurs(L) { const noms = new Set(Object.values(P).flatMap(c => [c.sub.split(' · ')[0], c.zone, c.region, c.pays]).filter(Boolean)), O = {};
  for (const n of [...noms].sort()) { const f = plat(n), S = [];
    for (const l of LANGUES) if (L[l].lieux[n]) for (const m of plat(L[l].lieux[n]).split(' ')) if (m.length > 2 && !VIDES.includes(m) && !f.includes(m) && !S.some(q => q.includes(m))) S.push(m);
    if (EN_PLUS[n]) S.push(EN_PLUS[n]); if (S.length) O[n] = S.join(' '); }
  return O; }
// un parcours par ligne : une PR ne montre que les golfs touchés
const ecrire = C => { const bloc = (o, n) => `"${n}":{\n${Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}\n}`;
  return `{"format":${C.format},"le":${JSON.stringify(C.le)},\n${bloc(C.langues, 'langues')},\n"ailleurs":${JSON.stringify(C.ailleurs)},\n${bloc(C.parcours, 'parcours')}}\n`; };

const langues = traductions(), neuf = { format: 1, le: C.le, langues, ailleurs: ailleurs(langues), parcours: {} };
const E = [];
for (const [id, c] of Object.entries(P)) { let v = '', taille = 0; try { v = empreinte(c); taille = fs.statSync(R + c.file).size; } catch (e) { E.push(`${id} : ${e.message}`); }
  neuf.parcours[id] = { ...c, taille, v }; }

if (!controle) {
  const change = ecrire({ ...neuf, le: '' }) !== ecrire({ ...C, le: '' });
  if (change) neuf.le = new Date(Math.max(Date.now(), Date.parse(C.le) + 1000)).toISOString().slice(0, 19) + 'Z';
  const t = ecrire(neuf); if (t !== brut) fs.writeFileSync(F, t);
  console.log(`catalogue.json : ${Object.keys(P).length} parcours, ${(t.length / 1024).toFixed(0)} Ko, ${change ? 'daté du ' + neuf.le : 'déjà à jour'}.`);
  for (const e of E) console.log('  ! ' + e);
} else {
  if (!E.length && ecrire(neuf) !== brut) E.push('la liste n’est pas au propre : lancer « node outils/catalogue.mjs »');
  try { const L = lire(brut); for (const id of L.refuses) E.push(`${id} : l'app refuserait ce parcours`); if (!Object.keys(L.langues).length) E.push('les traductions seraient refusées'); } catch (e) { E.push(e.message); }
  const cles = new Map();
  for (const [id, c] of Object.entries(P)) { if (!bon(id, c)) continue;
    if (cles.has(c.key)) E.push(`${id} : même « key » que ${cles.get(c.key)}, leurs parties se mélangeraient`); cles.set(c.key, id);
    for (const f of CARTE) if (!fs.existsSync(R + c.lidar + f)) E.push(`${id} : il manque ${c.lidar}${f}`);
    try { const H = JSON.parse(lis(c.file)).holes.slice().sort((a, b) => a.n - b.n); if (H.map(h => h.par).join() !== c.pars.join()) E.push(`${id} : les pars ne sont pas ceux de ${c.file}`);
      for (const t of c.tees) if (!H.every(h => h.dist[t] > 0)) E.push(`${id} : il manque des distances depuis les repères ${t}`); } catch (e) { E.push(`${id} : ${c.file} ne se lit pas (${e.message})`); } }
  // chaque note traduite dans les quatre langues, même dans une app sortie avant ce golf
  for (const l of LANGUES) { const { T } = langue(l, true); T.completer(C.langues[l]); T.manques.clear(); for (const c of Object.values(P)) for (const n of c.notes || []) T.note(n); for (const m of T.manques) E.push(`${l} : note sans traduction, « ${m} »`); }
  if (avant) { let A = null; try { A = JSON.parse(execFileSync('git', ['-C', R, 'show', avant + ':catalogue.json'], { maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] })); } catch (e) {} // la première fois, il n'y en a pas
    if (A) { const perdus = Object.keys(A.parcours).filter(i => !P[i]), msg = execFileSync('git', ['-C', R, 'log', '--format=%B', avant + '..HEAD']).toString();
      if (perdus.length && !msg.includes('[retrait]')) E.push(`golfs disparus de la liste : ${perdus.join(', ')}. Si c'est voulu : [retrait] dans le message d'un commit`);
      if (perdus.length > Object.keys(A.parcours).length * .1) E.push('plus d’un golf sur dix disparaît : les apps refuseraient cette liste');
      if (C.le < A.le || C.le === A.le && JSON.stringify(A) !== JSON.stringify(C)) E.push('la liste a changé sans une date plus récente, les apps ne la prendraient pas : lancer « node outils/catalogue.mjs »'); } }
  if (E.length) { console.error(`catalogue.json : ${E.length} problème(s), rien ne doit partir.`); for (const e of E.slice(0, 60)) console.error('  - ' + e); process.exit(1); }
  console.log(`catalogue.json : ${Object.keys(P).length} parcours vérifiés, liste du ${C.le}.`);
}

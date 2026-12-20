// Tee Line, outils de langue : ce que les trois outils (baliser, recenser, contrôler) ont en commun.
// Lecture du JavaScript de l'app (acorn), découpe des textes en « unités » à traduire, règles qui séparent
// un texte vu par le joueur d'une chaîne technique. Voir LISEZMOI.md.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as acorn from 'acorn';
import { parse as lireHtml } from 'parse5';
import * as R from './reglages.mjs';

export const ATOME = '\uFFFC';                 // tient la place d'une valeur ${…} dans un texte
export const FONCTIONS = ['tt', 'ttn', 'ttc', 'ttcn']; // les fonctions de langue.js
// place de leurs textes (les clés, toujours écrites en clair) parmi leurs arguments
export const CLES = { tt: [0], ttc: [0, 1], ttn: [1, 2], ttcn: [0, 2, 3] };
export const ICI = path.dirname(new URL(import.meta.url).pathname);
export const RACINE = path.dirname(path.dirname(ICI));

// attributs HTML lus ou vus par le joueur
export const ATTRIBUTS = new Set(['aria-label', 'title', 'placeholder', 'alt', 'aria-description', 'aria-valuetext', 'aria-roledescription']);
// balises qui font partie d'une phrase (elles restent dans le texte à traduire quand du texte les entoure)
const EN_LIGNE = new Set(['b', 'i', 'em', 'strong', 'u', 's', 'small', 'sup', 'sub', 'br', 'span', 'a', 'mark', 'kbd', 'abbr', 'wbr', 'code', 'q', 'cite', 'tspan']);
const VIDES = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'source', 'wbr', 'area', 'base', 'col', 'embed', 'track']);
// séparateurs et flèches de décor : ils restent en dehors du texte à traduire quand ils sont au bord
const SEPARATEUR = /[·•|/–—›‹→←↑↓]/;
const LETTRE = 'A-Za-zÀ-ÖØ-öø-ÿŒœ';
const MOT = new RegExp(`[${LETTRE}]{2,}|(^|[^${LETTRE}])[àÀyY](?![${LETTRE}])`);
export const aMot = s => MOT.test(String(s).replace(/&#?[a-z0-9]+;/gi, ' ').replace(/\{\d+\}|\{n\}/g, ' '));
const fort = c => c !== ATOME && !/\s/.test(c) && !SEPARATEUR.test(c);
const FERME = /[,;:.!?)\]»%]/, OUVRE = /[(\[«]/;

/* ---------- les fichiers de l'app ---------- */
export function fichiersApp(dir) {
  const js = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !R.FICHIERS_SANS_TEXTE.includes(f)).sort();
  return ['index.html', ...js];
}
// morceaux de JavaScript d'un fichier : tout le fichier pour un .js, chaque <script> en ligne pour une page
export function morceaux(nom, src) {
  if (!nom.endsWith('.html')) return [{ a: 0, b: src.length, module: !R.SCRIPTS_CLASSIQUES.includes(nom) }];
  const out = [], re = /<script([^>]*)>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(src))) {
    if (/\bsrc=|importmap|application\/json/.test(m[1])) continue;
    const a = m.index + m[0].indexOf('>') + 1;
    out.push({ a, b: a + m[2].length, module: /type="module"/.test(m[1]) });
  }
  return out;
}
export function analyser(code, module) {
  return acorn.parse(code, { ecmaVersion: 'latest', sourceType: module ? 'module' : 'script', preserveParens: true });
}
export function enfants(n) {
  const r = [];
  for (const k in n) {
    if (k === 'type' || k === 'start' || k === 'end') continue;
    const v = n[k];
    if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') r.push([x, k]); }
    else if (v && typeof v.type === 'string') r.push([v, k]);
  }
  return r;
}
export const ligne = (src, pos) => { let l = 1; for (let i = 0; i < pos; i++) if (src.charCodeAt(i) === 10) l++; return l; };

/* ---------- chaînes : du texte écrit dans le code au texte réel ---------- */
// rend le texte réel (« cuit ») et, pour chacun de ses caractères, sa place [a, b[ dans le texte écrit (« brut »)
export function cuire(brut) {
  let txt = ''; const pos = [];
  const met = (s, a, b) => { for (let k = 0; k < s.length; k++) { txt += s[k]; pos.push([a, b]); } };
  for (let i = 0; i < brut.length;) {
    const c = brut[i];
    if (c !== '\\') { if (c === '\r' && brut[i + 1] === '\n') { met('\n', i, i + 2); i += 2; } else { met(c, i, i + 1); i++; } continue; }
    const d = brut[i + 1];
    if (d === undefined) return null;
    if (d === '\n') { i += 2; continue; }
    if (d === '\r') { i += brut[i + 2] === '\n' ? 3 : 2; continue; }
    if (d === 'x') { const h = brut.slice(i + 2, i + 4); if (!/^[0-9a-fA-F]{2}$/.test(h)) return null; met(String.fromCharCode(parseInt(h, 16)), i, i + 4); i += 4; continue; }
    if (d === 'u') {
      if (brut[i + 2] === '{') { const j = brut.indexOf('}', i); if (j < 0) return null; met(String.fromCodePoint(parseInt(brut.slice(i + 3, j), 16)), i, j + 1); i = j + 1; continue; }
      const h = brut.slice(i + 2, i + 6); if (!/^[0-9a-fA-F]{4}$/.test(h)) return null; met(String.fromCharCode(parseInt(h, 16)), i, i + 6); i += 6; continue;
    }
    if (/[0-7]/.test(d)) { if (d === '0' && !/[0-9]/.test(brut[i + 2] || '')) { met('\0', i, i + 2); i += 2; continue; } return null; }
    const simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v' }[d];
    met(simple ?? d, i, i + 2); i += 2;
  }
  return { txt, pos };
}
// écrit un texte réel dans un gabarit `…`
export function pourGabarit(s) {
  let o = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = c.charCodeAt(0);
    if (c === '\\') o += '\\\\'; else if (c === '`') o += '\\`'; else if (c === '$' && s[i + 1] === '{') o += '\\$';
    else if (c === '\n') o += '\\n'; else if (c === '\r') o += '\\r'; else if (c === '\t') o += '\\t';
    else if (n < 32 || n === 0x2028 || n === 0x2029) o += '\\u' + n.toString(16).padStart(4, '0');
    else o += c;
  }
  return o;
}
// écrit un texte réel comme une chaîne JavaScript (guillemets simples, ou doubles s'il contient une apostrophe)
export function enChaine(s) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let o = q;
  for (const c of s) {
    const n = c.charCodeAt(0);
    if (c === '\\') o += '\\\\'; else if (c === q) o += '\\' + q; else if (c === '\n') o += '\\n'; else if (c === '\r') o += '\\r'; else if (c === '\t') o += '\\t';
    else if (n < 32 || n === 0x2028 || n === 0x2029) o += '\\u' + n.toString(16).padStart(4, '0');
    else o += c;
  }
  return o + q;
}

/* ---------- flux : une chaîne, un gabarit, ou une suite « 'a'+x+'b' » vue comme un seul texte ---------- */
const estTexte = n => (n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral';
// épine d'une suite de + : ep[k] couvre les feuilles 0 à k
function epine(n) { const ep = []; let x = n; while (x.type === 'BinaryExpression' && x.operator === '+') { ep.unshift(x); x = x.left; } ep.unshift(x); return ep; }
export function flux(racine, src) {
  const ep = epine(racine), feuilles = ep.map((x, k) => k ? x.right : x);
  const i0 = feuilles.findIndex(estTexte);
  if (i0 < 0) return null;
  const F = { racine, T: '', M: [], atomes: [], feuilles, ep };
  const atome = n => { F.T += ATOME; F.M.push({ at: F.atomes.length }); F.atomes.push(n); };
  const texte = (a, b, gabarit, attendu) => {
    const c = cuire(src.slice(a, b));
    if (!c || c.txt !== attendu) { F.illisible = true; return; }
    for (let k = 0; k < c.txt.length; k++) { F.T += c.txt[k]; F.M.push({ a: a + c.pos[k][0], b: a + c.pos[k][1], gabarit }); }
  };
  if (i0 > 0) atome(ep[i0 - 1]);
  for (let k = i0; k < feuilles.length; k++) {
    const f = feuilles[k];
    if (f.type === 'Literal' && typeof f.value === 'string') texte(f.start + 1, f.end - 1, false, f.value);
    else if (f.type === 'TemplateLiteral') {
      f.quasis.forEach((q, i) => {
        if (q.value.cooked == null) F.illisible = true; else texte(q.start, q.end, true, q.value.cooked);
        if (i < f.expressions.length) atome(f.expressions[i]);
      });
    } else atome(f);
  }
  if (F.T.replaceAll(ATOME, '').length !== F.M.filter(m => m.at == null).length) F.illisible = true;
  return F;
}

/* ---------- HTML écrit dans le code : balises, textes, attributs ---------- */
function attributsDe(T, a, b) {
  const out = [], re = /([^\s"'=<>/\uFFFC]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; const s = T.slice(a, b); let m;
  while ((m = re.exec(s))) {
    const v = m[2] ?? m[3], va = a + m.index + m[0].length - 1 - v.length;
    out.push({ nom: m[1].toLowerCase(), va, vb: va + v.length });
  }
  return out;
}
export function jetons(T) {
  const out = [], n = T.length; let i = 0, t0 = 0;
  const texte = (a, b) => { if (b > a) out.push({ k: 't', a, b }); };
  while (i < n) {
    if (T[i] === '<') {
      if (T.startsWith('<!--', i)) { const j = T.indexOf('-->', i + 4), f = j < 0 ? n : j + 3; texte(t0, i); out.push({ k: 'x', a: i, b: f }); i = t0 = f; continue; }
      const m = /^<(\/?)([A-Za-z][A-Za-z0-9:-]*|\uFFFC)/.exec(T.slice(i, i + 60));
      if (m) {
        texte(t0, i);
        let j = i + m[0].length, q = null;
        while (j < n) { const c = T[j]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; j++; }
        const incomplete = j >= n, fin = incomplete ? n : j + 1, nom = m[2].toLowerCase();
        const tok = { k: m[1] ? 'f' : 'o', a: i, b: fin, nom, incomplete, auto: !incomplete && T[fin - 2] === '/' };
        if (!m[1]) tok.attrs = attributsDe(T, i + m[0].length, incomplete ? fin : fin - 1);
        out.push(tok); i = t0 = fin;
        if (!m[1] && (nom === 'script' || nom === 'style') && !tok.auto) {
          const r = new RegExp('</' + nom + '\\s*>', 'i').exec(T.slice(i)), f = r ? i + r.index : n;
          if (f > i) out.push({ k: 'x', a: i, b: f }); i = t0 = f;
        }
        continue;
      }
    }
    i++;
  }
  texte(t0, n);
  return out;
}
export function arbre(T) {
  const racine = { k: 'r', enf: [], a: 0, b: T.length }, pile = [racine];
  for (const t of jetons(T)) {
    const haut = pile[pile.length - 1];
    if (t.k === 't' || t.k === 'x') haut.enf.push(t);
    else if (t.k === 'o') {
      const el = { k: 'e', nom: t.nom, attrs: t.attrs, enf: [], a: t.a, oa: t.a, ob: t.b, b: T.length, incomplete: t.incomplete };
      haut.enf.push(el);
      if (VIDES.has(t.nom) || t.auto || t.incomplete) el.b = t.b; else pile.push(el);
    } else {
      let k = pile.length - 1; while (k > 0 && pile[k].nom !== t.nom) k--;
      if (k > 0) { pile[k].b = t.b; pile.length = k; } else haut.enf.push({ k: 'x', a: t.a, b: t.b });
    }
  }
  return racine;
}
// unités d'un flux : [{a, b, genre}] ; a et b sont des places dans F.T
export function unites(F) {
  const T = F.T, out = [];
  // une unité ne commence pas par une ponctuation fermante et ne finit pas par une ouvrante : elle prend la valeur voisine
  // (« {0}, même club », « {0} : touchez la carte »), pour que la langue puisse déplacer la ponctuation et ses espaces
  const bords = (pa, pb, a, b) => {
    if (FERME.test(T[pa])) { let i = pa - 1; while (i >= a && /\s/.test(T[i])) i--; if (i >= a && T[i] === ATOME) pa = i; }
    if (OUVRE.test(T[pb - 1])) { let i = pb; while (i < b && /\s/.test(T[i])) i++; if (i < b && T[i] === ATOME) pb = i + 1; }
    return [pa, pb];
  };
  const plat = (a, b, genre) => {
    let pa = -1, pb = -1;
    for (let i = a; i < b; i++) if (fort(T[i])) { if (pa < 0) pa = i; pb = i + 1; }
    if (pa >= 0) [pa, pb] = bords(pa, pb, a, b);
    if (pa >= 0 && aMot(T.slice(pa, pb).replaceAll(ATOME, ' '))) out.push({ a: pa, b: pb, genre });
  };
  if (!/<[A-Za-z!/\uFFFC]/.test(T)) { plat(0, T.length, 'texte'); F.html = false; return out; }
  F.html = true;
  const attributs = el => { for (const at of el.attrs || []) if (ATTRIBUTS.has(at.nom) && at.vb > at.va) plat(at.va, at.vb, 'attribut ' + at.nom); };
  const voir = parent => {
    let suite = [];
    const finir = () => {
      if (!suite.length) return;
      let pa = -1, pb = -1, mot = false;
      for (const c of suite) if (c.k === 't') {
        for (let i = c.a; i < c.b; i++) if (fort(T[i])) { if (pa < 0) pa = i; pb = i + 1; }
        if (aMot(T.slice(c.a, c.b).replaceAll(ATOME, ' '))) mot = true;
      }
      if (pa >= 0) {
        // même règle des bords, sans sortir du texte où l'unité commence ou finit
        const ca = suite.find(c => c.k === 't' && pa >= c.a && pa < c.b), cb = suite.find(c => c.k === 't' && pb > c.a && pb <= c.b);
        [pa] = bords(pa, pb, ca.a, ca.b); [, pb] = bords(pa, pb, cb.a, cb.b);
      }
      const dedans = c => pa >= 0 && mot && c.a >= pa && c.b <= pb;
      for (const c of suite) if (c.k === 'e' && !dedans(c)) { attributs(c); voir(c); }
      if (pa >= 0 && mot) out.push({ a: pa, b: pb, genre: 'texte', balises: suite.some(c => c.k === 'e' && dedans(c)) });
      suite = [];
    };
    for (const c of parent.enf) {
      if (c.k === 't' || (c.k === 'e' && EN_LIGNE.has(c.nom))) suite.push(c);
      else { finir(); if (c.k === 'e') { attributs(c); voir(c); } }
    }
    finir();
  };
  voir(arbre(T));
  return out.sort((x, y) => x.a - y.a);
}
// places de F.T qui sont à l'intérieur d'une balise (hors valeur d'un attribut lu par le joueur) : rien ne s'y traduit
export function dansBalise(F) {
  const z = new Uint8Array(F.T.length);
  if (!F.html) return z;
  for (const t of jetons(F.T)) if (t.k === 'o' || t.k === 'f') {
    for (let i = t.a; i < t.b; i++) z[i] = 1;
    for (const at of t.attrs || []) if (ATTRIBUTS.has(at.nom)) for (let i = at.va; i < at.vb; i++) z[i] = 0;
  } else if (t.k === 'x') for (let i = t.a; i < t.b; i++) z[i] = 1;
  return z;
}

/* ---------- vu par le joueur, ou technique ? ---------- */
const NON_VUS = /^(addEventListener|removeEventListener|querySelector|querySelectorAll|getElementById|getElementsByClassName|getElementsByTagName|closest|matches|createElement|createElementNS|getAttribute|removeAttribute|hasAttribute|getItem|setItem|removeItem|add|remove|toggle|contains|getContext|setProperty|getPropertyValue|removeProperty|import|fetch|startsWith|endsWith|includes|indexOf|split|join|replace|replaceAll|match|test|padStart|padEnd|getUniformLocation|getAttribLocation|rpc|from|select|eq|order|channel|on|emit|dispatchEvent|CustomEvent|Event|animate|define|insertAdjacentHTML|toLocaleDateString|toLocaleTimeString|toLocaleString|DateTimeFormat|NumberFormat|PluralRules|toFixed|open|pushState|replaceState|log|warn|error|createObjectURL|encodeURIComponent|URL|Request|get|set|has|delete|setAttributeNS|in|neq|lt|gt|lte|gte|is|not|or|single|maybeSingle|limit|upsert|insert|update|invoke|subscribe|send|track|Error|TypeError|RangeError|matchMedia|parseFromString|normalize|localeCompare|RegExp|getPlugin|registerPlugin)$/;
const AFFECTATION_TECHNIQUE = /^(className|id|type|display|cssText|href|src|rel|target|role|tabIndex|name|method|position|width|height|left|top|right|bottom|transform|transition|opacity|background|color|font|fillStyle|strokeStyle|textAlign|textBaseline|lineCap|lineJoin|globalCompositeOperation|visibility|pointerEvents|cursor|overflow|zIndex|inputMode|autocomplete|enterKeyHint|touchAction|willChange|filter|clipPath|webkitClipPath|animation|backgroundImage|borderColor|strokeDasharray|strokeDashoffset|colorSpace|outputColorSpace|transitionDelay|transformOrigin|letterSpacing)$/;
const nomAppel = n => !n ? '' : n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' ? (n.property.name || (n.property.value != null ? String(n.property.value) : '')) : (n.type === 'Import' || n.type === 'ImportExpression') ? 'import' : '';
// d'après ce qui l'entoure dans le code : 'vu', 'technique', 'balise' (déjà dans tt), 'comparaison'
export function contexte(pile) {
  // pile : les nœuds du haut vers le bas, le dernier est la racine du flux ; on remonte les parenthèses, « ? : » et « || »
  let i = pile.length - 1, n = pile[i], p = pile[i - 1];
  while (p && (p.type === 'ParenthesizedExpression' || (p.type === 'ConditionalExpression' && p.test !== n) || p.type === 'LogicalExpression')) { i--; n = pile[i]; p = pile[i - 1]; }
  if (!p) return 'vu';
  if (/^(ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration|ImportExpression|TaggedTemplateExpression)$/.test(p.type)) return 'technique';
  if (p.type === 'ExpressionStatement' && n.type === 'Literal') return 'technique';
  if (p.type === 'CallExpression' || p.type === 'NewExpression') {
    if (p.callee === n) return 'vu';
    const cn = nomAppel(p.callee), idx = p.arguments.indexOf(n);
    if (FONCTIONS.includes(cn) && p.callee.type === 'Identifier') return CLES[cn].includes(idx) ? 'balise' : 'vu';
    if (p.callee.type === 'MemberExpression' && p.callee.object.name === 'TeeL') return 'technique';
    if (cn === 'setAttribute') { const a0 = p.arguments[0]; return idx === 0 || !(a0 && a0.type === 'Literal' && ATTRIBUTS.has(a0.value)) ? 'technique' : 'vu'; }
    if (NON_VUS.test(cn)) return (cn === 'insertAdjacentHTML' && idx === 1) || cn === 'join' || cn === 'padStart' || ((cn === 'replace' || cn === 'replaceAll') && idx === 1) ? 'vu' : 'technique';
    return 'vu';
  }
  if (p.type === 'MemberExpression') return p.property === n ? 'technique' : 'vu';
  if ((p.type === 'Property' || p.type === 'PropertyDefinition' || p.type === 'MethodDefinition') && p.key === n) return 'technique';
  if (p.type === 'BinaryExpression' && /^(===|!==|==|!=|in|instanceof)$/.test(p.operator)) return 'comparaison';
  if (p.type === 'SwitchCase' && p.test === n) return 'comparaison';
  if (p.type === 'AssignmentExpression' && p.right === n && p.left.type === 'MemberExpression' && AFFECTATION_TECHNIQUE.test(nomAppel(p.left))) return 'technique';
  return 'vu';
}
// d'après le texte lui-même (clé sans ses cases {0}) : 'vu', 'technique', 'nom' (nom propre, jamais traduit),
// 'mot' (un seul mot en minuscules sans accent : valeur technique le plus souvent) ou 'minuscules' (à classer)
const TECH = /^[a-z0-9_.#\-:\[\]="'>*,()/%+~^$|!?&;@{}·…\\ ]+$/;
const GLSL = /#include|vec[234]\b|gl_FragColor|uniform |attribute float|transformed\.|smoothstep/;
export function nature(cle, html) {
  const s = cle.replace(/\{\d+\}/g, '').replace(/\s+/g, ' ').trim();
  if (!aMot(s) || GLSL.test(s)) return 'technique';
  if (R.NOMS_PROPRES.test(s)) return 'nom';
  if (html) return R.DECOR.has(s) ? 'technique' : 'vu';
  if (R.TECHNIQUES.test(s)) return 'technique';
  if (TECH.test(s)) return R.MINUSCULES_VUES.has(s) ? 'vu' : /^[^ ]+$/.test(s) ? 'mot' : R.MINUSCULES_TECHNIQUES.test(s) ? 'technique' : 'minuscules';
  return 'vu';
}

/* ---------- le vrai langue.js, lancé hors du navigateur : les outils prouvent et contrôlent avec le code que l'app exécute ---------- */
export function chargerLangue(app, langue = 'fr') {
  const magasin = new Map();
  const ctx = {
    location: { search: langue === 'fr' ? '' : '?langue=' + langue }, URLSearchParams, console,
    sessionStorage: { getItem: k => (magasin.has(k) ? magasin.get(k) : null), setItem: (k, v) => magasin.set(k, String(v)), removeItem: k => magasin.delete(k) },
    document: { readyState: 'loading', documentElement: {}, styleSheets: [], ecrits: [], write(x) { this.ecrits.push(x); } },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(app, 'langue.js'), 'utf8'), ctx, { filename: 'langue.js' });
  // le fichier de la langue appelle TeeL.dico(code, textes, notes) : on garde ce qu'il donne, pour le contrôle
  const dico = ctx.TeeL.dico;
  ctx.TeeL.dico = (code, textes, notes) => { ctx.__dico = { code, textes, notes: notes || {} }; return dico(code, textes, notes); };
  const f = path.join(app, 'langues', langue + '.js');
  if (langue !== 'fr' && fs.existsSync(f)) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: 'langues/' + langue + '.js' });
  return ctx;
}

/* ---------- retouches.txt ---------- */
function lireEssai(l) {
  const e = { gabarit: l[2] === 'g', avec: {}, renomme: [] };
  for (const p of l.slice(4).split(' ; ')) {
    const a = p.indexOf(' := ');
    if (a >= 0) { e.renomme.push([p.slice(0, a).trim(), p.slice(a + 4).trim()]); continue; }
    const j = p.indexOf('=');
    e.avec[p.slice(0, j).trim()] = p.slice(j + 1).split(',').map(v => { try { return JSON.parse(v); } catch { return v.trim(); } });
  }
  return e;
}
export function lireRetouches(fichier = path.join(ICI, 'retouches.txt')) {
  const L = fs.readFileSync(fichier, 'utf8').split('\n'), out = [];
  for (let i = 0; i < L.length; i++) {
    const m = /^== (\S+)(?: ×(\d+|\*))?\s*$/.exec(L[i]);
    if (!m) { if (L[i].trim() && !L[i].startsWith('#')) throw new Error(`retouches.txt, ligne ${i + 1} : cette ligne n'est dans aucun bloc (un bloc commence par « == fichier » et s'arrête à la première ligne vide)`); continue; }
    const r = { fichier: m[1], fois: m[2] === '*' ? '*' : +(m[2] || 1), ligne: i + 1 }, avant = [], apres = []; let cible = avant;
    for (i++; i < L.length && L[i] !== ''; i++) {
      if (L[i] === '=>' && cible === avant) cible = apres;
      else if (/^\?\?[eg] /.test(L[i]) && cible === apres) r.essai = lireEssai(L[i]);
      else cible.push(L[i]);
    }
    if (cible !== apres || !avant.length) throw new Error(`retouches.txt, ligne ${r.ligne} : il manque le code d'avant ou la ligne « => »`);
    r.avant = avant.join('\n'); r.apres = apres.join('\n'); out.push(r);
  }
  return out;
}

/* ---------- textes écrits en dur dans une page : balises fixes et texte posé par le CSS (mêmes règles que TeeL.page dans langue.js) ---------- */
const LETTRES = /[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2}/;
const ATTRIBUTS_FIXES = ['aria-label', 'title', 'placeholder', 'alt'];
export function textesFixes(html) {
  const doc = lireHtml(html, { sourceCodeLocationInfo: true }), out = [];
  const propre = x => x.replace(/\s+/g, ' ').trim(), attr = (n, a) => (n.attrs || []).find(x => x.name === a)?.value;
  const aTexte = n => n.nodeName === '#text' ? LETTRES.test(n.value) : (n.childNodes || []).some(aTexte);
  const mettre = (texte, c, genre, n, plus = {}) => out.push({ cle: c ? texte + '|' + c : texte, texte, contexte: c || '', genre, ligne: n.sourceCodeLocation?.startLine || 0, ...plus });
  (function voir(n, corps) {
    if (n.nodeName === 'script') return;
    if (n.nodeName === 'style') {
      const css = (n.childNodes || []).map(c => c.value || '').join(''), re = /content\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')\s*(?=[;}!])/g; let m;
      while ((m = re.exec(css))) { const k = (m[1] ?? m[2]).replace(/\\(.)/g, '$1'); if (LETTRES.test(k)) mettre(k, '', 'css', n, { ligne: (n.sourceCodeLocation?.startLine || 0) + css.slice(0, m.index).split('\n').length - 1 }); }
      return;
    }
    if (n.attrs && attr(n, 'translate') === 'no') return;
    if (corps) {
      if (n.nodeName === '#text') {
        const k = propre(n.value); if (!LETTRES.test(k)) return;
        // une phrase coupée par une balise (« Touchez <b>ici</b> pour… ») serait traduite en morceaux : le contrôle la refuse
        const coupee = n.parentNode.childNodes.some(f => f !== n && (f.nodeName === '#text' ? LETTRES.test(f.value) : EN_LIGNE.has(f.nodeName) && aTexte(f)));
        mettre(k, attr(n.parentNode, 'data-tc'), 'texte', n.parentNode, { coupee });
        return;
      }
      for (const a of ATTRIBUTS_FIXES) { const v = attr(n, a), k = v && propre(v); if (k && LETTRES.test(k)) mettre(k, attr(n, 'data-tc'), 'attribut ' + a, n); }
    }
    for (const c of n.childNodes || []) voir(c, corps || n.nodeName === 'body');
  })(doc, false);
  return out;
}

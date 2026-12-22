// Ce que l'app demande à la base existe-t-il vraiment ? Chaque « from('table').select('colonnes') », filtre, tri, et chaque appel de fonction
// « rpc('nom', { arguments }) » écrit dans beta/*.js est comparé au vrai schéma. Une faute de frappe ici ne casse rien à l'écran :
// la demande échoue en silence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { nouvelleBase, DEPOT } from './base-locale.mjs';

const beta = path.join(DEPOT, 'beta');
const code = Object.fromEntries(fs.readdirSync(beta).filter(f => /\.(js|html)$/.test(f)).map(f => [f, fs.readFileSync(path.join(beta, f), 'utf8')]));

test('tables, colonnes et fonctions demandées par l\'app : elles existent toutes', async () => {
  const db = await nouvelleBase(), colonnes = {}, fonctions = {};
  for (const r of (await db.query(`select table_name t, column_name c from information_schema.columns where table_schema = 'public'`)).rows) (colonnes[r.t] ||= new Set()).add(r.c);
  for (const r of (await db.query(`select p.proname n, p.proargnames[1:p.pronargs] a, p.pronargs - p.pronargdefaults oblig from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public'`)).rows)
    fonctions[r.n] = { a: new Set(r.a || []), oblig: (r.a || []).slice(0, r.oblig) };
  const defauts = []; let vus = 0;
  for (const [f, texte] of Object.entries(code)) {
    for (const m of texte.matchAll(/\.from\('(\w+)'\)((?:\.\w+\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+)/g)) {
      const [, t, suite] = m; vus++;
      if (!colonnes[t]) { defauts.push(`${f} : table « ${t} » inconnue`); continue; }
      const voulu = (c, table = t) => { if (!colonnes[table].has(c)) defauts.push(`${f} : colonne « ${table}.${c} » inconnue`); };
      for (const s of suite.matchAll(/\.select\('([^']*)'/g)) for (const x of s[1].split(/,(?![^(]*\))/).map(x => x.trim())) {
        const j = /^(\w+)\((.*)\)$/.exec(x);
        if (j) { if (!colonnes[j[1]]) defauts.push(`${f} : table « ${j[1]} » inconnue`); else j[2].split(',').forEach(c => voulu(c.trim(), j[1])); }
        else if (x && x !== '*') voulu(x);
      }
      for (const s of suite.matchAll(/\.(?:eq|neq|in|is|gt|gte|lt|lte|order)\('(\w+)'/g)) voulu(s[1]);
      for (const s of suite.matchAll(/\.(?:insert|update|upsert)\(\{([^{}]*)\}/g)) for (const c of s[1].matchAll(/(?:^|,)\s*(\w+)\s*(?=[:,]|$)/g)) voulu(c[1]);
    }
    for (const m of texte.matchAll(/\.rpc\('(\w+)'(?:,\{((?:[^{}]|\{[^{}]*\})*)\})?/g)) {
      const [, n, args = ''] = m; vus++;
      const fct = fonctions[n]; if (!fct) { defauts.push(`${f} : fonction « ${n} » inconnue`); continue; }
      const donnes = new Set([...args.matchAll(/(?:^|,)\s*(\w+)\s*:/g)].map(x => x[1]));
      for (const a of donnes) if (!fct.a.has(a)) defauts.push(`${f} : ${n} n'a pas d'argument « ${a} »`);
      for (const a of fct.oblig) if (!donnes.has(a)) defauts.push(`${f} : ${n} attend l'argument « ${a} »`);
    }
  }
  console.log(`${vus} demandes de l'app comparées au schéma`);
  assert.ok(vus > 20, 'le test a bien trouvé les demandes de l\'app');
  assert.deepEqual([...new Set(defauts)], []);
});

// Faux Supabase pour les tests dans le navigateur.
//
// L'app parle à Supabase avec la bibliothèque supabase-js. Pendant les tests, on la remplace
// (crochet prévu par l'app : window.__teeMock, voir beta/compte.js) par un petit client qui
// envoie chaque demande à la BASE DE TEST LOCALE (PGlite, voir tests/base/base-locale.mjs).
//
// Résultat : les écrans du compte, l'envoi des parties, « Mes parties »… sont testés contre
// le vrai schéma, les vraies règles d'accès (RLS) et les vraies fonctions SQL de Tee Line,
// sans jamais toucher la base de production ni envoyer un seul e-mail.
//
// Connexion : le code à 6 chiffres est toujours 123456 (aucun e-mail n'est envoyé : on note l'adresse).
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nouvelleBase } from '../base/base-locale.mjs';

export const CODE_TEST = '123456';
const CLIENT = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'client-test.js'), 'utf8');

const nom = s => { if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error(`nom refusé : ${s}`); return `"${s}"`; };
const propre = v => v instanceof Date ? v.toISOString() : typeof v === 'bigint' ? Number(v) : v;
const ligne = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, propre(v)]));
const erreur = e => ({ data: null, error: { message: e.message || String(e), code: e.code || '', details: e.detail || null, hint: e.hint || null } });

export async function fauxSupabase() {
  const db = await nouvelleBase();
  const types = {};
  for (const r of (await db.query(`select table_name t, column_name c, udt_name u from information_schema.columns where table_schema='public'`)).rows)
    (types[r.t] ||= {})[r.c] = r.u.startsWith('_') ? r.u.slice(1) + '[]' : r.u;
  const fonctions = {};
  for (const r of (await db.query(`select p.proname n, p.proretset s, p.prorettype::regtype::text rt,
      p.proargnames[1:p.pronargs] noms, array(select format_type(t, null) from unnest(p.proargtypes) t) ty
      from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public'`)).rows)
    fonctions[r.n] = { setof: r.s, vide: r.rt === 'void', noms: r.noms || [], types: r.ty || [] };

  const journal = { emails: [], appels: [] };
  let panne = false; // true : le serveur ne répond plus (comme une panne de Supabase)

  // Chaque demande tourne dans une transaction, « dans la peau » de l'utilisateur, comme PostgREST
  async function comme(uid, f) {
    return db.transaction(async tx => {
      let anonyme = false;
      if (uid) {
        const u = (await tx.query('select is_anonymous from auth.users where id = $1', [uid])).rows[0];
        if (!u) throw Object.assign(new Error('JWT expired'), { code: 'PGRST301' });
        anonyme = u.is_anonymous;
      }
      const claims = uid ? { sub: uid, role: 'authenticated', is_anonymous: anonyme } : { role: 'anon' };
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
      await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
      return f(tx);
    });
  }

  function filtres(st, vals) {
    const w = [];
    for (const [op, c, v] of st.filtres || []) {
      const col = nom(c);
      if (op === 'is') { w.push(`${col} is ${v === null ? 'null' : v ? 'true' : 'false'}`); continue; }
      // comme le vrai serveur : la valeur est lue dans le type de la colonne (un identifiant mal écrit est refusé, code 22P02)
      const type = types[st.table]?.[c] || 'text';
      if (op === 'in') { vals.push(v.map(String)); w.push(`${col} = any($${vals.length}::${type}[])`); continue; }
      const sym = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' }[op];
      if (!sym) throw new Error(`filtre non géré par le faux serveur : ${op}`);
      vals.push(v === null ? null : String(v)); w.push(`${col} ${sym} $${vals.length}::${type}`);
    }
    return w.length ? ` where ${w.join(' and ')}` : '';
  }

  async function table(st, tx) {
    if (!types[st.table]) throw Object.assign(new Error(`relation "public.${st.table}" does not exist`), { code: '42P01' });
    const t = `public.${nom(st.table)}`, vals = [];
    if (st.op === 'select') {
      // la seule jointure de l'app : profils(colonnes), le joueur qui a écrit la ligne (colonne « auteur »), avec les règles de profils
      const joint = x => {
        const m = /^profils\(([\w, ]+)\)$/.exec(x);
        if (!m) throw new Error(`le faux serveur ne gère pas cette jointure : ${x}`);
        return `(select row_to_json(j) from (select ${m[1].split(',').map(c => nom(c.trim())).join(', ')} from public.profils q where q.id = ${t}.auteur) j) as profils`;
      };
      const cols = (st.sel || '*').split(/,(?![^(]*\))/).map(x => x.trim()).map(x => x === '*' ? '*' : /[()!:]/.test(x) ? joint(x) : nom(x)).join(', ');
      const where = filtres(st, vals);
      if (st.compte) {
        const n = Number((await tx.query(`select count(*) n from ${t}${where}`, vals)).rows[0].n);
        if (st.tete) return { data: null, count: n, error: null };
      }
      let q = `select ${cols} from ${t}${where}`;
      if (st.ordre?.length) q += ' order by ' + st.ordre.map(([c, asc]) => `${nom(c)} ${asc ? 'asc' : 'desc'}`).join(', ');
      if (st.plage) q += ` limit ${+st.plage[1] - +st.plage[0] + 1} offset ${+st.plage[0]}`;
      else if (st.limite) q += ` limit ${+st.limite}`;
      const rows = (await tx.query(q, vals)).rows.map(ligne);
      if (st.un) {
        if (rows.length > 1) return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } };
        if (!rows.length && st.un === 'un') return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } };
        return { data: rows[0] || null, error: null };
      }
      return { data: rows, error: null };
    }
    const val = (c, v) => { vals.push(v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v); return `$${vals.length}::${types[st.table][c] || 'text'}`; };
    if (st.op === 'insert') {
      const lignes = Array.isArray(st.v) ? st.v : [st.v];
      const cols = Object.keys(lignes[0]);
      const v = lignes.map(r => `(${cols.map(c => val(c, r[c])).join(', ')})`).join(', ');
      await tx.query(`insert into ${t} (${cols.map(nom).join(', ')}) values ${v}`, vals);
      return { data: null, error: null };
    }
    if (st.op === 'update') {
      const set = Object.entries(st.v).map(([c, v]) => `${nom(c)} = ${val(c, v)}`).join(', ');
      await tx.query(`update ${t} set ${set}${filtres(st, vals)}`, vals);
      return { data: null, error: null };
    }
    if (st.op === 'delete') {
      await tx.query(`delete from ${t}${filtres(st, vals)}`, vals);
      return { data: null, error: null };
    }
    throw new Error(`opération non gérée : ${st.op}`);
  }

  async function rpc(st, tx) {
    const f = fonctions[st.nom];
    if (!f) return { data: null, error: { message: `Could not find the function public.${st.nom}`, code: 'PGRST202' } };
    const args = st.args || {}, vals = [], parts = [];
    f.noms.forEach((n, i) => {
      if (!(n in args)) return;
      const v = args[n], ty = f.types[i];
      vals.push(ty === 'jsonb' || ty === 'json' ? JSON.stringify(v) : v);
      parts.push(`${nom(n)} => $${vals.length}::${ty}`);
    });
    const q = `select * from public.${nom(st.nom)}(${parts.join(', ')})`;
    const rows = (await tx.query(q, vals)).rows.map(ligne);
    if (f.setof) return { data: rows, error: null };
    if (f.vide) return { data: null, error: null };
    const r = rows[0] || {};
    return { data: r[st.nom] ?? Object.values(r)[0] ?? null, error: null };
  }

  async function auth(st) {
    if (st.op === 'otp') { journal.emails.push(st.email); return { data: {}, error: null }; }
    if (st.op === 'verify') {
      if (st.token !== CODE_TEST) return { data: { user: null, session: null }, error: { message: 'Token has expired or is invalid', status: 403, code: 'otp_expired' } };
      if (st.type === 'email_change' && st.uid) {
        await db.query('update auth.users set email = $1, is_anonymous = false where id = $2', [st.email, st.uid]);
      }
      let u = (await db.query('select * from auth.users where lower(email) = lower($1)', [st.email])).rows[0];
      if (!u) {
        await db.query('reset role');
        await db.query('insert into auth.users (id, email) values ($1, $2)', [randomUUID(), st.email]);
        u = (await db.query('select * from auth.users where lower(email) = lower($1)', [st.email])).rows[0];
      }
      return { data: { user: ligne(u), session: { user: ligne(u) } }, error: null };
    }
    // Compte d'essai (lot 109) : l'app essaie le code refusé comme mot de passe. Aucun compte des essais n'en a un.
    if (st.op === 'motdepasse') return { data: { user: null, session: null }, error: { message: 'Invalid login credentials', status: 400, code: 'invalid_credentials' } };
    if (st.op === 'anon') {
      const id = randomUUID();
      await db.query('insert into auth.users (id, is_anonymous) values ($1, true)', [id]);
      const u = (await db.query('select * from auth.users where id = $1', [id])).rows[0];
      return { data: { user: ligne(u), session: { user: ligne(u) } }, error: null };
    }
    if (st.op === 'updateUser') return { data: { user: null }, error: null };
    if (st.op === 'utilisateur') {
      const u = st.uid && (await db.query('select * from auth.users where id = $1', [st.uid])).rows[0];
      return { data: { user: u ? ligne(u) : null }, error: u ? null : { message: 'User not found', status: 404 } };
    }
    throw new Error(`auth non gérée : ${st.op}`);
  }

  async function traiter(st) {
    journal.appels.push(st.k === 'table' ? `${st.op} ${st.table}` : st.k === 'rpc' ? `rpc ${st.nom}` : `auth ${st.op}`);
    if (panne) return { data: null, error: { message: 'Failed to fetch', code: '' } };
    try {
      if (st.k === 'auth') return await auth(st);
      return await comme(st.uid, tx => st.k === 'rpc' ? rpc(st, tx) : table(st, tx));
    } catch (e) { return erreur(e); }
  }

  return {
    db, journal, CODE_TEST,
    set panne(v) { panne = v; }, get panne() { return panne; },
    // À appeler avant page.goto : installe le faux client dans la page
    async brancher(cible) {
      await cible.exposeFunction('__teeBase', st => traiter(st));
      await cible.addInitScript(CLIENT);
    },
    // Lecture directe de la base (comme l'administrateur), pour vérifier ce que l'app a écrit
    async sql(q, v = []) { await db.query('reset role'); await db.query(`select set_config('request.jwt.claims', '', false)`); return (await db.query(q, v)).rows.map(ligne); },
    // Un compte déjà existant, déjà connecté dans la page (évite de refaire l'écran de connexion)
    async compte(email, { type = 'gratuit', pseudo = null } = {}) {
      const id = randomUUID();
      await this.sql('insert into auth.users (id, email) values ($1, $2)', [id, email]);
      await this.sql('update public.profils set type_compte = $2::public.type_compte, pseudo = $3 where id = $1', [id, type, pseudo]);
      const u = (await this.sql('select * from auth.users where id = $1', [id]))[0];
      return { id, user: u };
    },
  };
}

// Ouvre la session d'un compte dans la page (avant le chargement de l'app)
export async function connecter(page, user) {
  await page.addInitScript(u => { if (!localStorage.getItem('tee.test.session')) localStorage.setItem('tee.test.session', JSON.stringify({ user: u })); }, user);
}

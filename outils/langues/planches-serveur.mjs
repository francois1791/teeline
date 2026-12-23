// Faux serveur des comptes pour les planches de langue (planches.mjs).
//
// L'app parle à Supabase. Pour photographier les écrans d'un joueur connecté (Réglages, Espace membre,
// Mes relevés, Espace master) sans toucher la vraie base ni envoyer un seul e-mail,
// on branche ce faux serveur sur le crochet prévu par l'app (window.__teeMock, voir beta/compte.js).
// Il garde en mémoire quelques joueurs inventés, toujours les mêmes, et répond comme la base :
// chaque joueur ne voit que ses parties, le master voit les demandes de tout le monde.
// Ce n'est PAS un test de la base (les règles d'accès réelles sont testées ailleurs, sur le vrai schéma) :
// c'est un décor, identique d'une langue à l'autre, pour comparer les écrans.
//
// Le code de connexion est toujours 123456.

export const CODE = '123456';
const J = 864e5, H = 36e5;
const uid = n => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
// les joueurs inventés (prénoms sans rapport avec de vrais comptes)
export const JOUEURS = {
  camille: { id: uid(1), email: 'camille@exemple.fr', pseudo: 'Camille', type: 'gratuit', depuis: 97 },       // membre
  alex: { id: uid(2), email: 'alex@exemple.fr', pseudo: 'Alex', type: 'abonne', depuis: 201 },                  // abonné
  sam: { id: uid(3), email: 'sam@exemple.fr', pseudo: 'Sam', type: 'gratuit', vip: 47, depuis: 150 },           // VIP contributeur
  master: { id: uid(4), email: 'master@exemple.fr', pseudo: 'François', type: 'master', depuis: 372 },          // master
  lea: { id: uid(5), email: 'lea@exemple.fr', pseudo: 'Léa', type: 'gratuit', depuis: 64 },                     // a demandé à contribuer
  hugo: { id: uid(6), email: 'hugo@exemple.fr', pseudo: 'Hugo', type: 'abonne', depuis: 30 },
  ines: { id: uid(7), email: 'ines@exemple.fr', pseudo: null, type: 'gratuit', depuis: 3 },
};

// tirage au sort reproductible (toujours les mêmes parties)
const hasard = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- parties inventées, à partir de la ligne de jeu de chaque trou ----
const longueur = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
// point à « s » mètres du départ le long de la ligne de jeu, décalé de « o » mètres sur le côté
function pointSur(p, s, o = 0) {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (s <= d || i === p.length - 1) { const t = Math.max(0, Math.min(1, s / d)), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; return [a[0] + ux * d * t - uz * o, a[1] + uz * d * t + ux * o]; }
    s -= d;
  }
  return p.at(-1);
}
const clubPour = d => d > 195 ? 'DR' : d > 175 ? 'B3' : d > 160 ? 'H4' : d > 148 ? 'F5' : d > 136 ? 'F6' : d > 124 ? 'F7' : d > 112 ? 'F8' : d > 98 ? 'F9' : d > 78 ? 'PW' : d > 55 ? 'GW' : d > 14 ? 'SW' : 'PT';
function jouerTrou(r, D, h, clubs) {
  const L = longueur(h.p), pin = h.p.at(-1), E = [];
  const ll = ([x, z]) => ({ lat: +(D.proj.lat0 - z / D.proj.my).toFixed(7), lon: +(D.proj.lon0 + x / D.proj.mx).toFixed(7) });
  let s = 0, pos = h.p[0];
  const pose = (q, genre = 'coup', club = null) => { const m = genre === 'coup' ? Math.round(Math.hypot(q[0] - pos[0], q[1] - pos[1])) : null; E.push({ genre, ...ll(q), club: genre === 'coup' && clubs ? club : null, metres: m }); pos = q; };
  // grands coups jusqu'aux abords du green
  for (let k = 0; k < 4 && L - s > 60; k++) {
    const reste = L - s, vise = k === 0 && h.par > 3 ? 185 + r() * 55 : Math.min(reste, 120 + r() * 60);
    if (reste - vise < 35) break;
    s += vise; const q = pointSur(h.p, s, (r() - .5) * (k === 0 ? 46 : 26));
    pose(q, 'coup', clubPour(vise));
    if (k === 0 && h.par > 3 && r() < .07) { // une balle dans l'eau de temps en temps : pénalité, puis drop
      E.push({ genre: 'penalite', ...ll(q), club: null, metres: null });
      const q2 = pointSur(h.p, s - 12, (r() - .5) * 10); E.push({ genre: 'drop', ...ll(q2), club: null, metres: null }); pos = q2; }
  }
  // approche : sur le green 6 fois sur 10
  const reste = Math.hypot(pin[0] - pos[0], pin[1] - pos[1]), a = r() * 6.283;
  if (r() < .6) { const d = 2 + r() * 9; pose([pin[0] + Math.cos(a) * d, pin[1] + Math.sin(a) * d], 'coup', clubPour(reste)); }
  else { const d = 14 + r() * 12; pose([pin[0] + Math.cos(a) * d, pin[1] + Math.sin(a) * d], 'coup', clubPour(reste));
    const d2 = 1 + r() * 4, a2 = r() * 6.283; pose([pin[0] + Math.cos(a2) * d2, pin[1] + Math.sin(a2) * d2], 'coup', 'SW'); }
  // putts : un ou deux, rarement trois
  const np = r() < .32 ? 1 : r() < .9 ? 2 : 3;
  for (let k = 1; k < np; k++) { const d = .4 + r() * 1.2, a3 = r() * 6.283; pose([pin[0] + Math.cos(a3) * d, pin[1] + Math.sin(a3) * d], 'coup', 'PT'); }
  pose(pin, 'coup', 'PT'); E.at(-1).genre = 'trou';
  return E;
}
function partie(r, D, cid, joueur, id, debut, { depart = 'white', clubs = true, trous = D.holes.length } = {}) {
  const scores = D.holes.map(() => null), coups = []; let total = 0, t = debut;
  for (const h of D.holes.slice(0, trous)) {
    const E = jouerTrou(r, D, h, clubs);
    E.forEach((e, i) => { t += 3 * 6e4; coups.push({ partie: id, trou: h.n, numero: i + 1, ...e, joue_le: new Date(t).toISOString() }); });
    scores[h.n - 1] = E.filter(e => e.genre !== 'drop').length; total += scores[h.n - 1]; t += 4 * 6e4;
  }
  return [{ id, joueur, parcours: cid, depart, trou_debut: 1, debut: new Date(debut).toISOString(), fin: new Date(t).toISOString(), total, trous, scores, maj: new Date(t).toISOString() }, coups];
}

// golfs : { phare: <contenu de data.json>, … } ; maintenant : l'heure (fixe) du parcours des écrans, en millisecondes
export function fauxServeur({ maintenant, golfs }) {
  const iso = t => new Date(t).toISOString();
  const T = { users: [], profils: [], parties: [], coups: [], releves: [], retours: [], candidatures: [], invites: [], surcharges: [], vent: [] };
  for (const j of Object.values(JOUEURS)) {
    T.users.push({ id: j.id, email: j.email, is_anonymous: false, created_at: iso(maintenant - j.depuis * J) });
    T.profils.push({ id: j.id, pseudo: j.pseudo, type_compte: j.type, contributeur: !!j.vip, vip_depuis: j.vip ? iso(maintenant - j.vip * J) : null, cree_le: iso(maintenant - j.depuis * J) });
  }
  // parties : l'abonné a de quoi remplir ses statistiques, le membre trois parties, le VIP et le master une chacun
  const r = hasard(20261220); let n = 0;
  const ajoute = (qui, cid, ilYA, o) => { if (!golfs[cid]) return; n++; const id = `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const [p, c] = partie(r, golfs[cid], cid, JOUEURS[qui].id, id, maintenant - ilYA * J - 5 * H, o); T.parties.push(p); T.coups.push(...c); };
  [[2, 'phare'], [9, 'chiberta'], [16, 'phare'], [23, 'phare'], [37, 'imperatrice'], [51, 'phare'], [72, 'chiberta'], [96, 'phare'], [130, 'phare']].forEach(([d, c]) => ajoute('alex', c, d, { depart: 'white' }));
  [[5, 'phare'], [19, 'ilbarritz'], [40, 'phare']].forEach(([d, c]) => ajoute('camille', c, d, { depart: 'yellow', clubs: false }));
  ajoute('sam', 'phare', 8, {}); ajoute('master', 'phare', 3, {}); ajoute('hugo', 'chiberta', 12, {}); ajoute('lea', 'phare', 6, { clubs: false }); ajoute('lea', 'ilbarritz', 15, { clubs: false });
  // relevés du VIP : drapeaux et départs du jour, autour de l'emplacement actuel
  const D = golfs.phare;
  if (D) {
    const ll = (x, z) => [+(D.proj.lat0 - z / D.proj.my).toFixed(7), +(D.proj.lon0 + x / D.proj.mx).toFixed(7)];
    const rel = (id, trou, genre, couleur, dx, dz, prec, statut, hCree, plus = {}) => { const h = D.holes.find(x => x.n === trou), a = genre === 'drapeau' ? h.p.at(-1) : h.p[0];
      const [alat, alon] = ll(a[0], a[1]), [lat, lon] = ll(a[0] + dx, a[1] + dz);
      T.releves.push({ id, auteur: JOUEURS.sam.id, parcours: 'phare', trou, genre, couleur, lat, lon, ancien_lat: alat, ancien_lon: alon, precision_m: prec, duree_s: 20, note: null, statut, commentaire: null, cree_le: iso(maintenant - hCree * H), decide_le: null, vu_le: null, ...plus }); };
    rel(1, 4, 'drapeau', '', 6, -4, 2.4, 'valide', 30 * 24, { decide_le: iso(maintenant - 29 * 24 * H), vu_le: iso(maintenant - 28 * 24 * H) });
    rel(2, 9, 'depart', 'yellow', -3, 5, 3.1, 'valide', 12 * 24, { decide_le: iso(maintenant - 11 * 24 * H), vu_le: iso(maintenant - 10 * 24 * H) });
    rel(3, 12, 'drapeau', '', 9, 3, 2.8, 'valide', 50, { decide_le: iso(maintenant - 26 * H) });
    rel(4, 15, 'depart', 'white', 4, 14, 9.5, 'refuse', 49, { decide_le: iso(maintenant - 26 * H), commentaire: 'Précision trop faible : à refaire à découvert' });
    rel(5, 2, 'drapeau', '', -7, 5, 3.6, 'attente', 3, { note: 'Drapeau au fond à droite ce matin' });
    rel(6, 7, 'depart', 'red', 2, -6, 7.2, 'attente', 2);
  }
  T.retours.push({ id: 1, auteur: JOUEURS.hugo.id, texte: 'Sur le trou 7 la distance au drapeau saute de 20 m quand je passe sous les arbres.', contexte: 'phare · iPhone OS 26.2', cree_le: iso(maintenant - 5 * H), lu_le: null },
    { id: 2, auteur: JOUEURS.camille.id, texte: 'Très belle carte. Une idée : garder le dernier club choisi.', contexte: 'chiberta · iPhone OS 26.1', cree_le: iso(maintenant - 3 * J), lu_le: iso(maintenant - 2 * J) });
  T.candidatures.push({ auteur: JOUEURS.lea.id, statut: 'attente', cree_le: iso(maintenant - 20 * H) });
  // vent : une prévision par heure, 18 km/h d'ouest-sud-ouest, pour chaque parcours
  const h0 = Math.floor(maintenant / H) * 3600;
  for (const cid of Object.keys(golfs)) T.vent.push({ parcours: cid, lat: golfs[cid].proj.lat0, lon: golfs[cid].proj.lon0, previsions: Array.from({ length: 16 }, (_, k) => [h0 + (k - 3) * 3600, 18 + (k % 3), 250]) });
  let serie = { releves: 100, retours: 100, invites: 100 };

  const journal = { emails: [], appels: [] };
  const profil = id => T.profils.find(p => p.id === id);
  const master = u => !!u && profil(u)?.type_compte === 'master';
  // ce que le joueur a le droit de lire (comme les règles d'accès de la base)
  const lisible = {
    parties: (x, u) => x.joueur === u, coups: (x, u) => T.parties.some(p => p.id === x.partie && p.joueur === u),
    releves: (x, u) => master(u) || x.auteur === u, retours: (x, u) => master(u) || x.auteur === u, candidatures: (x, u) => master(u) || x.auteur === u,
    invites: (x, u) => x.hote === u, profils: () => true, surcharges: () => true, vent: () => true,
  };
  const cmp = (a, b) => a == null ? (b == null ? 0 : 1) : b == null ? -1 : a < b ? -1 : a > b ? 1 : 0;
  const filtre = (rows, st) => rows.filter(x => (st.filtres || []).every(([op, c, v, v2]) => {
    const a = x[c];
    if (op === 'not') return !(v === 'is' ? (v2 === null ? a == null : a === v2) : v === 'eq' ? String(a) === String(v2) : false);
    if (op === 'is') return v === null ? a == null : a === v;
    if (op === 'in') return v.map(String).includes(String(a));
    if (op === 'eq') return String(a) === String(v);
    if (op === 'neq') return String(a) !== String(v);
    if (a == null) return false;
    return op === 'gt' ? a > v : op === 'gte' ? a >= v : op === 'lt' ? a < v : op === 'lte' ? a <= v : true;
  }));
  // « a, b, profils(pseudo, cree_le) » : colonnes, plus le profil de l'auteur quand il est demandé
  function colonnes(sel, x) {
    if (!sel || sel.trim() === '*') return { ...x };
    const o = {}; const m = /(^|,)\s*profils\(([^)]*)\)/.exec(sel); let s = sel;
    if (m) { const p = profil(x.auteur); o.profils = p ? Object.fromEntries(m[2].split(',').map(c => [c.trim(), p[c.trim()] ?? null])) : null; s = sel.replace(m[0], m[1] ? '' : '').replace(/^,/, ''); }
    for (const c of s.split(',').map(c => c.trim()).filter(Boolean)) { if (c === '*') Object.assign(o, x); else o[c] = x[c] ?? null; }
    return o;
  }
  function table(st, u) {
    const t = T[st.table]; if (!t) return { data: null, error: { message: `relation "public.${st.table}" does not exist`, code: '42P01' } };
    const vus = t.filter(x => lisible[st.table](x, u));
    if (st.op === 'select') {
      let rows = filtre(vus, st);
      if (st.compte && st.tete) return { data: null, count: rows.length, error: null };
      for (const [c, asc] of (st.ordre || []).slice().reverse()) rows = rows.slice().sort((a, b) => asc ? cmp(a[c], b[c]) : cmp(b[c], a[c]));
      if (st.plage) rows = rows.slice(st.plage[0], st.plage[1] + 1); else if (st.limite) rows = rows.slice(0, st.limite);
      rows = rows.map(x => colonnes(st.sel, x));
      if (st.un) { if (rows.length > 1 || (!rows.length && st.un === 'un')) return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } }; return { data: rows[0] || null, error: null }; }
      return { data: JSON.parse(JSON.stringify(rows)), error: null, ...(st.compte ? { count: rows.length } : {}) };
    }
    if (st.op === 'insert') { for (const v of [].concat(st.v)) t.push({ ...(serie[st.table] ? { id: ++serie[st.table] } : {}), cree_le: iso(maintenant), ...v }); return { data: null, error: null }; }
    if (st.op === 'update') { for (const x of filtre(vus, st)) Object.assign(x, st.v); return { data: null, error: null }; }
    if (st.op === 'delete') { const out = new Set(filtre(vus, st)); T[st.table] = t.filter(x => !out.has(x)); if (st.table === 'parties') T.coups = T.coups.filter(c => T.parties.some(p => p.id === c.partie)); return { data: null, error: null }; }
    return { data: null, error: { message: `opération non gérée : ${st.op}` } };
  }
  const F = { // les fonctions de la base dont l'app se sert
    enregistrer_partie(u, { p, c }) { T.parties = T.parties.filter(x => x.id !== p.id); T.coups = T.coups.filter(x => x.partie !== p.id);
      T.parties.push({ ...p, joueur: u, maj: iso(maintenant) }); T.coups.push(...(c || []).map(x => ({ ...x, partie: p.id }))); return null; },
    demander_contributeur(u) { T.candidatures = T.candidatures.filter(x => x.auteur !== u); T.candidatures.push({ auteur: u, statut: 'attente', cree_le: iso(maintenant) }); return 'attente'; },
    supprimer_mon_compte(u) { T.users = T.users.filter(x => x.id !== u); T.profils = T.profils.filter(x => x.id !== u); T.parties = T.parties.filter(x => x.joueur !== u); return null; },
    comptes_master(u, { p_q }) { const q = (p_q || '').toLowerCase();
      return T.profils.filter(p => !q || (p.pseudo || '').toLowerCase().includes(q)).map(p => { const rv = T.releves.filter(x => x.auteur === p.id), v = rv.filter(x => x.statut === 'valide');
        return { id: p.id, pseudo: p.pseudo, type_compte: p.type_compte, contributeur: p.contributeur, parties: T.parties.filter(x => x.joueur === p.id).length, valides: v.length, refuses: rv.filter(x => x.statut === 'refuse').length,
          prec_moy: v.length ? Math.round(v.reduce((a, x) => a + x.precision_m, 0) / v.length * 10) / 10 : null }; }).sort((a, b) => cmp(a.pseudo, b.pseudo)); },
    decider_candidature(u, { p_joueur, p_ok }) { const c = T.candidatures.find(x => x.auteur === p_joueur); if (c) c.statut = p_ok ? 'acceptee' : 'refusee'; if (p_ok) { const p = profil(p_joueur); if (p) { p.contributeur = true; p.vip_depuis = iso(maintenant); } } return null; },
    donner_statut(u, { p_joueur, p_vip }) { const p = profil(p_joueur); if (p) { p.contributeur = !!p_vip; p.vip_depuis = p_vip ? iso(maintenant) : null; } return null; },
    decider_releve(u, { p_id, p_valider, p_commentaire }) { const x = T.releves.find(y => String(y.id) === String(p_id)); if (x) { x.statut = p_valider ? 'valide' : 'refuse'; x.commentaire = p_commentaire || null; x.decide_le = iso(maintenant); } return null; },
    releves_vus(u) { for (const x of T.releves) if (x.auteur === u && x.statut !== 'attente' && !x.vu_le) x.vu_le = iso(maintenant); return null; },
    proposer_releve(u, a) { const id = ++serie.releves; T.releves.push({ id, auteur: u, parcours: a.p_parcours, trou: a.p_trou, genre: a.p_genre, couleur: a.p_couleur || '', lat: a.p_lat, lon: a.p_lon, ancien_lat: a.p_ancien_lat ?? null, ancien_lon: a.p_ancien_lon ?? null,
      precision_m: a.p_precision, duree_s: a.p_duree ?? 20, note: a.p_note || null, statut: master(u) ? 'valide' : 'attente', commentaire: null, cree_le: iso(maintenant), decide_le: master(u) ? iso(maintenant) : null, vu_le: null }); return { id, statut: master(u) ? 'valide' : 'attente' }; },
  };
  function auth(st) {
    if (st.op === 'otp') { journal.emails.push(st.email); return { data: {}, error: null }; }
    if (st.op === 'verify' || st.op === 'apple') {
      if (st.op === 'apple') st = { ...st, email: st.token, token: CODE };
      if (st.token !== CODE) return { data: { user: null, session: null }, error: { message: 'Token has expired or is invalid', status: 403, code: 'otp_expired' } };
      let u = T.users.find(x => (x.email || '').toLowerCase() === String(st.email).toLowerCase());
      if (!u) { u = { id: uid(9), email: st.email, is_anonymous: false, created_at: iso(maintenant) }; T.users.push(u); T.profils.push({ id: u.id, pseudo: null, type_compte: 'gratuit', contributeur: false, vip_depuis: null, cree_le: iso(maintenant) }); }
      if (st.op === 'apple') u.app_metadata = { providers: ['apple'] };
      return { data: { user: { ...u }, session: { user: { ...u } } }, error: null };
    }
    if (st.op === 'utilisateur') { const u = T.users.find(x => x.id === st.uid); return { data: { user: u ? { ...u } : null }, error: u ? null : { message: 'User not found', status: 404 } }; }
    if (st.op === 'updateUser') return { data: { user: null }, error: null };
    return { data: null, error: { message: `auth non gérée : ${st.op}` } };
  }
  return {
    T, journal, JOUEURS,
    set maintenant(t) { maintenant = t; },
    utilisateur: nom => ({ ...T.users.find(u => u.id === JOUEURS[nom].id) }),
    traiter(st) {
      journal.appels.push(st.k === 'table' ? `${st.op} ${st.table}` : st.k === 'rpc' ? `rpc ${st.nom}` : `auth ${st.op}`);
      try {
        if (st.k === 'auth') return auth(st);
        if (st.k === 'rpc') return F[st.nom] ? { data: F[st.nom](st.uid, st.args || {}), error: null } : { data: null, error: { message: `Could not find the function public.${st.nom}`, code: 'PGRST202' } };
        return table(st, st.uid);
      } catch (e) { return { data: null, error: { message: e.message || String(e), code: '' } }; }
    },
  };
}

// Le client posé dans la page avant l'app : il a la forme de supabase-js et envoie chaque demande au faux serveur (window.__teeFaux).
export const CLIENT = `(() => {
  const CLE = 'tee.test.session';
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch (e) { return null; } };
  const ecrire = s => { try { s ? localStorage.setItem(CLE, JSON.stringify(s)) : localStorage.removeItem(CLE); } catch (e) {} };
  const appel = async st => { if (navigator.onLine === false) return { data: null, error: { message: 'TypeError: Failed to fetch', code: '' } }; st.uid = lire()?.user?.id || null; return window.__teeFaux(st); };
  const requete = table => {
    const st = { k: 'table', table, op: 'select', sel: '*', filtres: [], ordre: [] };
    const f = op => (c, v) => { st.filtres.push([op, c, v]); return b; };
    const b = {
      select(c = '*', o = {}) { if (st.op === 'select') { st.sel = c; if (o.count) st.compte = o.count; if (o.head) st.tete = true; } return b; },
      eq: f('eq'), neq: f('neq'), gt: f('gt'), gte: f('gte'), lt: f('lt'), lte: f('lte'), is: f('is'), in: f('in'),
      not(c, op, v) { st.filtres.push(['not', c, op, v]); return b; },
      order(c, o = {}) { st.ordre.push([c, o.ascending !== false]); return b; },
      limit(n) { st.limite = n; return b; }, range(a, z) { st.plage = [a, z]; return b; },
      maybeSingle() { st.un = 'peut'; return b; }, single() { st.un = 'un'; return b; },
      insert(v) { st.op = 'insert'; st.v = v; return b; }, update(v) { st.op = 'update'; st.v = v; return b; }, delete() { st.op = 'delete'; return b; },
      then(ok, ko) { return appel(st).then(ok, ko); },
    };
    return b;
  };
  const indispo = async () => ({ data: null, error: { message: 'cancel' } });
  window.__teeMock = {
    auth: {
      async getSession() { return { data: { session: lire() }, error: null }; },
      async getUser() { return lire() ? appel({ k: 'auth', op: 'utilisateur' }) : { data: { user: null }, error: null }; },
      async signInWithOtp(v) { return appel({ k: 'auth', op: 'otp', email: v.email }); },
      async verifyOtp(v) { const r = await appel({ k: 'auth', op: 'verify', email: v.email, token: v.token, type: v.type }); if (r.data?.user) ecrire({ user: r.data.user }); return r; },
      async signInWithIdToken(v) { const r = await appel({ k: 'auth', op: 'apple', token: v.token, nonce: v.nonce }); if (r.data?.user) ecrire({ user: r.data.user }); return r; }, // le jeton est ici l'adresse elle-même
      async signInWithPassword() { return { data: {}, error: { code: 'invalid_credentials', message: 'Invalid login credentials' } }; }, // aucun joueur n'a de mot de passe
      async updateUser(v) { return appel({ k: 'auth', op: 'updateUser', email: v?.email }); },
      signInWithPasskey: indispo, registerPasskey: indispo, signInWithOAuth: indispo,
      passkey: { async list() { return { data: [] }; } },
      async signOut() { ecrire(null); return { error: null }; },
      onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
    },
    from: requete,
    rpc(nom, args = {}) { return { then: (ok, ko) => appel({ k: 'rpc', nom, args }).then(ok, ko) }; },
    channel() { const c = { on() { return c; }, subscribe() { return c; }, send() {}, unsubscribe() {} }; return c; },
    removeChannel() {},
  };
})();`;

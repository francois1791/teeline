// Règles d'accès de la base (RLS) : qui peut lire ou modifier quoi.
// Lancer : npm run test:base   (aucun réseau, aucune écriture sur le vrai serveur)
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { nouvelleBase, avecJoueurs, en, admin, J, partie, DEPOT } from './base-locale.mjs';

let db;
const lignes = async (sql, p) => (await db.query(sql, p)).rows;
const nb = async (sql, p) => Number((await lignes(sql, p))[0].n);
async function refuse(promesse, motif) {
  await assert.rejects(promesse, e => (motif ? motif.test(e.message) : true), 'cette action aurait dû être refusée');
}
const PA = '11111111-1111-4111-8111-111111111111'; // partie du joueur A
const PB = '22222222-2222-4222-8222-222222222222'; // partie du joueur B

before(async () => {
  db = await nouvelleBase();
  await avecJoueurs(db);
  await en(db, J.A); await db.query('select public.enregistrer_partie($1::jsonb, $2::jsonb)', partie(PA, 3).map(JSON.stringify));
  await en(db, J.B); await db.query('select public.enregistrer_partie($1::jsonb, $2::jsonb)', partie(PB, 4).map(JSON.stringify));
  await admin(db);
});

test('toutes les tables publiques ont leurs règles d\'accès (RLS) activées', async () => {
  await admin(db);
  const sans = await lignes(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`);
  assert.deepEqual(sans, [], 'tables sans RLS : ' + sans.map(r => r.relname).join(', '));
});

test('sans compte : aucune donnée personnelle lisible, seules les corrections de drapeaux le sont', async () => {
  await en(db, null);
  for (const t of ['profils', 'parties', 'coups', 'releves', 'invites']) {
    assert.equal(await nb(`select count(*) n from public.${t}`), 0, `table ${t} lisible sans compte`);
  }
  await refuse(db.query('select count(*) from public.retours'), /permission denied/);
  await refuse(db.query('select count(*) from public.candidatures'), /permission denied/);
  assert.ok(await nb('select count(*) n from public.surcharges') >= 0);
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie('33333333-3333-4333-8333-333333333333').map(JSON.stringify)), /permission denied/);
  await refuse(db.query('select public.supprimer_mon_compte()'), /permission denied/);
  await refuse(db.query('select * from public.comptes_master(null)'), /permission denied/);
});

test('A ne voit ni les parties ni les coups de B', async () => {
  await en(db, J.A);
  const ids = (await lignes('select id from public.parties')).map(r => r.id);
  assert.deepEqual(ids, [PA]);
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PB]), 0);
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PA]), 3);
});

test('A ne peut ni modifier, ni effacer, ni écraser la partie de B', async () => {
  await en(db, J.A);
  await refuse(db.query(`update public.parties set total=1 where id=$1`, [PB]), /permission denied/);
  const efface = await db.query('delete from public.parties where id=$1', [PB]);
  assert.equal(efface.affectedRows ?? 0, 0, 'A a pu effacer la partie de B');
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie(PB, 9).map(JSON.stringify)), /autre joueur/);
  await refuse(db.query(`insert into public.coups(partie,trou,numero) values ($1,1,9)`, [PB]), /permission denied/);
  await admin(db);
  assert.equal(await nb('select total n from public.parties where id=$1', [PB]), 4, 'la partie de B a changé');
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PB]), 4);
});

test('un joueur ne change que son pseudo, jamais son type de compte ni le profil d\'un autre', async () => {
  await en(db, J.A);
  await db.query(`update public.profils set pseudo='Alice' where id=$1`, [J.A]);
  await refuse(db.query(`update public.profils set type_compte='master' where id=$1`, [J.A]), /permission denied/);
  await refuse(db.query(`update public.profils set contributeur=true where id=$1`, [J.A]), /permission denied/);
  const autre = await db.query(`update public.profils set pseudo='pirate' where id=$1`, [J.B]);
  assert.equal(autre.affectedRows ?? 0, 0);
  await refuse(db.query(`insert into public.profils(id,type_compte) values (gen_random_uuid(),'master')`), /row-level security|violates/);
  const del = await db.query('delete from public.profils where id=$1', [J.A]);
  assert.equal(del.affectedRows ?? 0, 0);
  assert.equal((await lignes('select count(*)::int n from public.profils'))[0].n, 1, 'A voit d\'autres profils que le sien');
  await admin(db);
  assert.equal((await lignes(`select type_compte from public.profils where id=$1`, [J.A]))[0].type_compte, 'gratuit');
  assert.equal((await lignes(`select pseudo from public.profils where id=$1`, [J.B]))[0].pseudo, null);
});

test('le choix du club est gardé pour tout membre, pas pour un invité anonyme (l\'app est gratuite depuis le 22 décembre)', async () => {
  const P = '44444444-4444-4444-8444-444444444444', Q = '55555555-5555-4555-8555-555555555555', R = '66666666-6666-4666-8666-666666666666';
  for (const [qui, id] of [[J.A, P], [J.ABO, Q], [J.X, R]]) { await en(db, qui); await db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie(id, 2, 'DR').map(JSON.stringify)); }
  await admin(db);
  const club = async id => (await lignes('select distinct club from public.coups where partie=$1', [id])).map(r => r.club);
  assert.deepEqual(await club(P), ['DR'], 'membre');
  assert.deepEqual(await club(Q), ['DR'], 'abonné');
  assert.deepEqual(await club(R), [null], 'invité anonyme');
});

test('les fonctions du master sont refusées aux autres joueurs', async () => {
  await en(db, J.A);
  await refuse(db.query('select * from public.comptes_master(null)'), /master/);
  await refuse(db.query('select public.donner_statut($1, true)', [J.A]), /master/);
  await refuse(db.query('select public.decider_candidature($1, true)', [J.A]), /master/);
  await refuse(db.query('select public.decider_releve(1, true, null)'), /master/);
  await en(db, J.M);
  assert.ok((await lignes('select * from public.comptes_master(null)')).length >= 5);
});

test('relevés GPS : réservés aux VIP, chacun ne voit que les siens, le master voit tout', async () => {
  const args = ['phare', 3, 'drapeau', '', 43.49, -1.544, 43.4901, -1.5441, 3.2, 20, 12, 'test'];
  const sql = 'select public.proposer_releve($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) r';
  await en(db, J.A); await refuse(db.query(sql, args), /VIP/);
  await en(db, J.X); await refuse(db.query(sql, args), /non connecté/);
  await en(db, J.V); const r = (await lignes(sql, args))[0].r; assert.equal(r.statut, 'attente');
  await refuse(db.query(sql, ['phare', 3, 'drapeau', '', 43.49, -1.544, null, null, 9.5, 20, 12, '']), /précision/);
  await en(db, J.B); assert.equal(await nb('select count(*) n from public.releves'), 0);
  await en(db, J.M); assert.equal(await nb('select count(*) n from public.releves'), 1);
  await db.query('select public.decider_releve($1, true, $2)', [r.id, 'ok']);
  await en(db, null); assert.equal(await nb(`select count(*) n from public.surcharges where parcours='phare' and trou=3`), 1);
});

test('retours (« Signaler un problème ») : privés, sauf pour le master ; un invité anonyme ne peut pas écrire', async () => {
  await en(db, J.A); await db.query(`insert into public.retours(auteur,texte,contexte) values ($1,'bug A','phare')`, [J.A]);
  await refuse(db.query(`insert into public.retours(auteur,texte) values ($1,'usurpé')`, [J.B]), /row-level security/);
  await en(db, J.B); assert.equal(await nb('select count(*) n from public.retours'), 0);
  const maj = await db.query(`update public.retours set lu_le=now()`); assert.equal(maj.affectedRows ?? 0, 0);
  await en(db, J.X); await refuse(db.query(`insert into public.retours(auteur,texte) values ($1,'x')`, [J.X]), /row-level security/);
  await en(db, J.M); assert.equal(await nb('select count(*) n from public.retours'), 1);
});

test('garde-fous : 600 coups au plus, trou entre 1 et 18', async () => {
  await en(db, J.A);
  const [p, c] = partie('66666666-6666-4666-8666-666666666666', 601);
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', [JSON.stringify(p), JSON.stringify(c)]), /trop de coups/);
  const [p2, c2] = partie('77777777-7777-4777-8777-777777777777', 1); c2[0].trou = 19;
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', [JSON.stringify(p2), JSON.stringify(c2)]), /check/);
});

test('« Supprimer mon compte » efface tout ce qui appartient au joueur, et seulement à lui', async () => {
  await en(db, J.A); await db.query('select public.supprimer_mon_compte()');
  await admin(db);
  assert.equal(await nb('select count(*) n from auth.users where id=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.profils where id=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.parties where joueur=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PA]), 0);
  assert.equal(await nb('select count(*) n from public.retours where auteur=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.parties where id=$1', [PB]), 1, 'la partie de B a disparu');
});

// Le jeu à plusieurs est en pause : éteint dans l'app depuis le 17 décembre, fermé sur le serveur depuis le 22
// (rapport P-13, migration 20261224010000). Seuls les droits sont retirés : rien n'est effacé.
const ID = '99999999-9999-4999-8999-999999999999';
const JEU = [
  `creer_salon('phare',1,'Abo','#e4572e','white')`, `infos_salon('1234')`, `rejoindre_salon('1234','Al','#e4572e','white')`,
  `lancer_salon('${ID}')`, `quitter_salon('${ID}')`, `etat_salon('${ID}')`, `publier_etat('${ID}','{}'::jsonb)`,
  `est_membre('${ID}')`, `etat_valide('{}'::jsonb)`,
];
async function jeuFerme(base) {
  for (const qui of [null, J.X, J.A, J.ABO, J.M]) {
    await en(base, qui);
    for (const f of JEU) await refuse(base.query(`select * from public.${f}`), /permission denied for function/);
    for (const t of ['salons', 'salon_joueurs']) await refuse(base.query(`select * from public.${t}`), /permission denied for table/);
  }
  await admin(base);
}

test('jeu à plusieurs en pause : aucune de ses fonctions ne répond, ses tables ne se lisent pas', async () => {
  await jeuFerme(db);
});

test('un joueur ne peut appeler que les fonctions dont l\'app se sert', async () => {
  await admin(db);
  const ouvertes = async role => (await lignes(`select p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege($1, p.oid, 'execute') order by 1`, [role])).map(r => r.f);
  assert.deepEqual(await ouvertes('authenticated'), ['comptes_master', 'decider_candidature', 'decider_releve', 'demander_contributeur',
    'donner_statut', 'enregistrer_partie', 'est_abonne', 'est_master', 'mon_type', 'proposer_releve', 'releves_vus', 'suis_anonyme', 'supprimer_mon_compte']);
  assert.deepEqual(await ouvertes('anon'), ['suis_anonyme']);
});

// Ce test joue les lignes écrites dans supabase/LISEZMOI.md : si elles vieillissent, il le dit.
test('jeu à plusieurs : les lignes de supabase/LISEZMOI.md le rallument, la migration le referme sans rien effacer', async () => {
  const base = await nouvelleBase();
  await avecJoueurs(base);
  const lit = async (sql, p) => (await base.query(sql, p)).rows;
  const doc = fs.readFileSync(path.join(DEPOT, 'supabase', 'LISEZMOI.md'), 'utf8');
  const bloc = doc.split('## Jouer à plusieurs')[1].split(/\n## /)[0].match(/```sql\n([\s\S]*?)```/)[1];
  await admin(base); await base.exec(bloc);

  // une partie entière : créer, regarder avant de se connecter, rejoindre (membre, puis invité), lancer, partager, relire
  await en(base, J.ABO);
  const { id, code } = (await lit(`select * from public.creer_salon('phare',1,'Abo','#e4572e','white')`))[0];
  await en(base, null); assert.equal((await lit('select * from public.infos_salon($1)', [code]))[0].hote_prenom, 'Abo');
  for (const qui of [J.A, J.X]) { await en(base, qui); await base.query(`select * from public.rejoindre_salon($1,'Al','#2e7de4','yellow')`, [code]); }
  await en(base, J.ABO); await base.query('select public.lancer_salon($1)', [id]);
  await en(base, J.A); await base.query('select public.publier_etat($1,$2::jsonb)', [id, '{"s":{"1":4},"t":2,"k":4,"f":false}']);
  assert.equal((await lit('select public.etat_salon($1) e', [id]))[0].e.joueurs.length, 3);
  assert.equal((await lit('select * from public.salon_joueurs')).length, 3, 'les joueurs de la partie se voient (direct)');
  await en(base, J.B); assert.equal((await lit('select * from public.salons')).length, 0, 'une partie se voit sans en faire partie');

  // refermé : plus rien ne répond, la partie est toujours dans la base
  await admin(base); await base.exec(fs.readFileSync(path.join(DEPOT, 'supabase', 'migrations', '20261224010000_fermer_multijoueur.sql'), 'utf8'));
  await jeuFerme(base);
  assert.equal((await lit('select * from public.salon_joueurs')).length, 3, 'la fermeture a effacé des joueurs');

  // et le reste vit sa vie : la purge des invités de la nuit, la suppression d'un compte qui avait créé une partie
  await base.query(`update auth.users set created_at = now() - interval '8 days' where id = $1`, [J.X]);
  await base.query('select public.purger_invites_anonymes()');
  assert.equal((await lit('select * from public.salon_joueurs')).length, 2, 'invité de plus de 7 jours');
  await en(base, J.ABO); await base.query('select public.supprimer_mon_compte()');
  await admin(base); assert.equal((await lit('select * from public.salons')).length, 0, 'partie du compte supprimé');
});

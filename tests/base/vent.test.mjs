// Le vent (depuis le 20 décembre) : l'app ne demande plus le vent à un service météo depuis le téléphone.
// La base le relève auprès de MET Norway pour chaque parcours et le range dans la table « vent » ; l'app lit cette table.
// Un parcours ajouté dans l'app sans sa ligne dans cette table n'aurait jamais de vent, sans aucun message : ce contrôle le voit.
// Lancer : npm run test:base   (base de test locale, aucun réseau, rien sur le vrai serveur)
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import geo from 'geographiclib-geodesic';
import { nouvelleBase, en, admin } from './base-locale.mjs';
import { catalogue } from '../outils/catalogue.mjs';

let db, table = false;
const lignes = async (sql, p) => (await db.query(sql, p)).rows;
const C = catalogue(), IDS = Object.keys(C);

before(async () => {
  db = await nouvelleBase();
  await admin(db);
  table = (await lignes(`select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'vent'`)).length > 0;
});

test(`vent : chacun des ${IDS.length} parcours du catalogue a sa ligne, au bon endroit`, async t => {
  if (!table) return t.skip('cette copie de l\'app n\'a pas encore la table « vent »');
  await admin(db);
  const V = Object.fromEntries((await lignes('select parcours, lat, lon from public.vent')).map(r => [r.parcours, r]));
  const sans = IDS.filter(i => !V[i]);
  assert.deepEqual(sans, [], `parcours sans ligne de vent (ajouter une migration, voir outils/parcours/vent_sql.py) : ${sans.join(', ')}`);
  const enTrop = Object.keys(V).filter(i => !C[i]);
  assert.deepEqual(enTrop, [], `lignes de vent sans parcours dans l'app : ${enTrop.join(', ')}`);
  const loin = IDS.map(i => [i, geo.Geodesic.WGS84.Inverse(C[i].ll[0], C[i].ll[1], +V[i].lat, +V[i].lon).s12]).filter(([, m]) => m > 500);
  assert.deepEqual(loin, [], `vent relevé à plus de 500 m du parcours : ${loin.map(([i, m]) => `${i} ${Math.round(m)} m`).join(', ')}`);
});

test('vent : lisible par tout le monde, même sans compte ; personne ne peut l\'écrire depuis l\'app', async t => {
  if (!table) return t.skip('cette copie de l\'app n\'a pas encore la table « vent »');
  for (const qui of [null, '00000000-0000-4000-8000-00000000000a']) {
    await en(db, qui);
    const r = await lignes(`select parcours, previsions, maj from public.vent where parcours = 'phare'`);
    assert.equal(r.length, 1, 'la ligne du Phare se lit');
    assert.ok(Array.isArray(r[0].previsions), 'previsions est une liste');
    const refuse = p => assert.rejects(p, /permission denied/, 'cette écriture aurait dû être refusée');
    await refuse(db.query(`update public.vent set previsions = '[[0, 99, 0]]' where parcours = 'phare'`));
    await refuse(db.query(`insert into public.vent (parcours, lat, lon) values ('faux', 0, 0)`));
    await refuse(db.query(`delete from public.vent where parcours = 'phare'`));
  }
  await admin(db);
});

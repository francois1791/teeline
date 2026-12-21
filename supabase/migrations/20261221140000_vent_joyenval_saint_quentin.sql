-- Vent des parcours ajoutés le 21/12 (Joyenval Retz et Marly, Saint-Quentin-en-Yvelines Rouge et Bleu). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('joyenvalretz', 48.8911, 2.0199),
  ('joyenvalmarly', 48.8905, 2.0312),
  ('saintquentinrouge', 48.7917, 1.9908),
  ('saintquentinbleu', 48.7924, 1.9964)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

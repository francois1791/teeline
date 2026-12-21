-- Vent des parcours ajoutés dans la nuit du 21/12 (Golf National L'Aigle, La Boulie, Saint-Germain, Touquet Le Manoir, Courson). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('aigle', 48.7537, 2.0912),
  ('boulievallee', 48.7799, 2.1508),
  ('bouliefore', 48.7795, 2.1435),
  ('saintgermain', 48.9176, 2.0549),
  ('touquetmanoir', 50.4973, 1.5963),
  ('coursonlilas', 48.5995, 2.1333),
  ('coursonorange', 48.5944, 2.1285),
  ('coursonvert', 48.5991, 2.1332),
  ('coursonnoir', 48.5952, 2.1275)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

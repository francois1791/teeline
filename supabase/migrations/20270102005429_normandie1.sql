-- 18 golfs de Normandie. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('amiraute', 49.3135, 0.1091),
  ('belleme', 48.3690, 0.5527),
  ('cabourghome', 49.2834, -0.1500),
  ('caen', 49.2247, -0.3459),
  ('champdebataille', 49.1606, 0.8683),
  ('clecy', 48.8934, -0.5109),
  ('coutainville', 49.0565, -1.5942),
  ('deauville', 49.3405, 0.0789),
  ('evreux', 49.0377, 1.1106),
  ('foretverte', 49.5487, 1.1072),
  ('garcelles', 49.0919, -0.2967),
  ('granville', 48.8727, -1.5656),
  ('houlgate', 49.2989, -0.0405),
  ('leryposes', 49.3075, 1.2142),
  ('montsaintaignan', 49.4781, 1.0820),
  ('omahamanoir', 49.3368, -0.7707),
  ('omahamer', 49.3413, -0.7716),
  ('vaudreuil', 49.2561, 1.2222)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

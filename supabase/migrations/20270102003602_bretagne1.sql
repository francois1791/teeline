-- 14 golfs de Bretagne et de La Baule. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('bretesche', 47.4851, -2.1751),
  ('ciceblossac', 48.0348, -1.7647),
  ('dinard', 48.6318, -2.1387),
  ('freslonniere', 48.1018, -1.7713),
  ('labaulebleu', 47.3263, -2.3417),
  ('labaulerouge', 47.3126, -2.3324),
  ('lesormes', 48.4909, -1.7219),
  ('ploemeurocean', 47.7228, -3.4819),
  ('rennes', 48.0643, -1.7439),
  ('rhuyskerver', 47.5311, -2.8619),
  ('rocherssevigne', 48.0773, -1.1740),
  ('saintlaurent', 47.6569, -3.1107),
  ('saintmalo', 48.4942, -1.8428),
  ('valqueven', 47.8026, -3.4231)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- Vent : seize parcours du Canada et d'Irlande. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('ballybunionold', 52.5012, -9.6773),
  ('banffsprings', 51.1715, -115.5402),
  ('cabotcliffs', 46.2524, -61.2863),
  ('cabotlinks', 46.2348, -61.3080),
  ('capilano', 49.3501, -123.1252),
  ('europeanclub', 52.8562, -6.0687),
  ('greywolf', 50.4466, -116.2481),
  ('highlandslinks', 46.6572, -60.4057),
  ('jasper', 52.8836, -118.0479),
  ('lahinchold', 52.9402, -9.3518),
  ('oldhead', 51.6104, -8.5368),
  ('portmarnock', 53.4075, -6.1205),
  ('royalcountydown', 54.2233, -5.8766),
  ('stgeorges', 43.6747, -79.5306),
  ('tralee', 52.3030, -9.8581),
  ('waterville', 51.8424, -10.1988)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- Capdepera, Andratx et Real Club de Golf de Tenerife. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('andratx', 39.5478, 2.4224),
  ('capdepera', 39.6993, 3.3988),
  ('tenerife', 28.4810, -16.3775)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

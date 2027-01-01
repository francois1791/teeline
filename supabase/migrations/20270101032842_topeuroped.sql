-- Top 20 des pays d'Europe, quatrième lot : 9 parcours (France, Danemark, Grèce, Slovénie, Chypre). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('arboretum', 46.1989, 14.6168),
  ('esery', 46.1378, 6.2422),
  ('hersonissos', 35.2881, 25.3589),
  ('langeso', 55.4290, 10.2110),
  ('pontroyal', 43.7050, 5.2058),
  ('royaloak', 55.3674, 9.2122),
  ('secretvalley', 34.6909, 32.6014),
  ('struer', 56.5509, 8.5501),
  ('vestfyns', 55.2933, 10.1127)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

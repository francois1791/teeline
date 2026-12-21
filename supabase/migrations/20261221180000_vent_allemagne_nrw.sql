-- Vent des parcours ajoutés le 21/12 (Allemagne : Gut Lärchenhof, Köln Refrath, Bad Münstereifel). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('gutlarchenhof', 51.0406, 6.7885),
  ('koln', 50.9710, 7.1263),
  ('badmunstereifel', 50.5717, 6.7286)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

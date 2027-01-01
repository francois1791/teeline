-- Top 20 des pays d'Europe, quatorzième lot : 4 golfs (Italie). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('castelconturbia', 45.6513, 8.5734),
  ('menaggio', 46.0200, 9.2127),
  ('petersberg', 46.3944, 11.3778),
  ('roveritj', 45.1899, 7.5565)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

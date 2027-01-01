-- Top 20 des pays d'Europe, quinzième lot : La Peñaza et Royal Ternesse. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('penaza', 41.6264, -1.0275),
  ('ternesse', 51.2163, 4.5037)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

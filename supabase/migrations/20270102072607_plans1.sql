-- Golf du Havre, Son Quint et Son Vida. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('lehavre', 49.5688, 0.1319),
  ('sonquint', 39.5958, 2.6031),
  ('sonvida', 39.5879, 2.5943)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

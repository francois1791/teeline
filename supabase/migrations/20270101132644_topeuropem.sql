-- Top 20 des pays d'Europe, treizième lot : 2 golfs (Italie). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('pavoniere', 43.8385, 11.0537),
  ('puntaala', 42.8019, 10.7712)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

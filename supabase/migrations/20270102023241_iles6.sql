-- Salobre Golf, Old Course. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('salobre', 27.7819, -15.6450)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

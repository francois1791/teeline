-- Tecina Golf, La Gomera. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('tecina', 28.0380, -17.1904)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

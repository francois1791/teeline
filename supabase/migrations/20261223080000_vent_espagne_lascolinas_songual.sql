-- Vent des parcours ajoutés le 21/12 (Espagne : Las Colinas, Son Gual). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('lascolinas', 37.9274, -0.8105),
  ('songual', 39.5661, 2.7991)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

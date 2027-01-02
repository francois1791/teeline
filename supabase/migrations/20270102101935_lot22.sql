-- Samanah, Marrakech. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('samanah', 31.4994, -8.0417)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

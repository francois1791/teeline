-- Vent du parcours ajouté le 21/12 (Espagne : Golf del Sur). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('golfdelsur', 28.0340, -16.6079)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

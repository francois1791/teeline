-- Vent du parcours ajouté le 21/12 (Allemagne, Bade-Wurtemberg : St. Leon-Rot, parcours St. Leon). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('stleonrot', 49.2490, 8.6226)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

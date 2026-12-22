-- Vent du parcours ajouté le 21/12 (Allemagne, Basse-Saxe : Hittfeld). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('hittfeld', 53.3975, 9.9545)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

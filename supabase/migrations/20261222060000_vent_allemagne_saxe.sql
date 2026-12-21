-- Vent des parcours ajoutés le 21/12 (Allemagne, Saxe : Dresden Elbflorenz). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('elbflorenz', 50.9751, 13.7021)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

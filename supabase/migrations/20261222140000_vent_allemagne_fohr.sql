-- Vent du parcours ajouté le 21/12 (Allemagne, Schleswig-Holstein : Föhr). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('fohr', 54.6880, 8.5189)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

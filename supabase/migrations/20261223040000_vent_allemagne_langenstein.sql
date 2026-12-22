-- Vent du parcours ajouté le 21/12 (Allemagne, Bade-Wurtemberg : Langenstein). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('langenstein', 47.8420, 8.8955)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

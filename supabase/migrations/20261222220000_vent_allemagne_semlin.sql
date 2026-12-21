-- Vent du parcours ajouté le 21/12 (Allemagne, Brandebourg : Semlin). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('semlin', 52.6407, 12.4000)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

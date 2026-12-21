-- Vent du parcours ajouté le 21/12 (Allemagne, Bavière : St. Eurach). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('sainteurach', 47.7879, 11.3410)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

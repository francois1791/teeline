-- Vent du parcours ajouté le 21/12 (Allemagne, Mecklembourg-Poméranie-Occidentale : Wittenbeck). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('wittenbeck', 54.1258, 11.7828)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

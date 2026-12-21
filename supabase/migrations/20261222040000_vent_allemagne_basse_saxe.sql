-- Vent des parcours ajoutés le 21/12 (Allemagne, Basse-Saxe : St. Dionys, Green Eagle Nord, Hardenberg Niedersachsen). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('stdionys', 53.3275, 10.4062),
  ('greeneaglenord', 53.3258, 10.2357),
  ('hardenbergniedersachsen', 51.6561, 10.0076)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

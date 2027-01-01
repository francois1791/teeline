-- Nouvelle liste Leading Courses, troisième lot : 10 golfs. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('elprat', 41.5769, 2.0535),
  ('empordadunes', 42.0122, 3.1384),
  ('haciendalinks', 36.2422, -5.3135),
  ('havelte', 52.7836, 6.2541),
  ('kralingen', 51.9338, 4.5315),
  ('liemeer', 52.1898, 4.7453),
  ('rhoon', 51.8381, 4.4529),
  ('saintdonat', 43.6275, 6.9533),
  ('wimereux', 50.7886, 1.6157),
  ('wouwseplantage', 51.4781, 4.3628)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- Nouvelle liste Leading Courses, deuxième lot : 10 golfs. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('alicante', 38.3774, -0.4268),
  ('ameland', 53.4489, 5.6497),
  ('bergvliet', 51.6397, 4.7994),
  ('crossmoor', 51.2236, 5.6386),
  ('fagnes', 50.5097, 5.8777),
  ('herkenbosche', 51.1729, 6.0656),
  ('meloneras', 27.7514, -15.6195),
  ('mergelhof', 50.7567, 5.9475),
  ('salgados', 37.0958, -8.3255),
  ('wittem', 50.7915, 5.8959)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

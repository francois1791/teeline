-- Italie, Émirats, Turquie, Afrique du Sud : huit parcours. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('dubaicreek', 25.2428, 55.3342),
  ('durban', -29.8206, 31.0346),
  ('gloriaold', 36.8471, 31.1016),
  ('jumeirahearth', 25.0192, 55.1968),
  ('lykialinks', 36.8309, 31.1976),
  ('majlis', 25.0862, 55.1648),
  ('marcosimone', 41.9636, 12.6362),
  ('yaslinks', 24.4761, 54.5962)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

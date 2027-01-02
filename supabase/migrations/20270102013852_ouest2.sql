-- Ouest, Saint-Cyprien, Santa Ponsa et Son Parc : 10 parcours. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('dieppe', 49.9166, 1.0545),
  ('iroise', 48.4204, -4.2047),
  ('odet', 47.8903, -4.0728),
  ('saintcast', 48.6091, -2.2386),
  ('saintcyprien', 42.6428, 3.0165),
  ('saintgatien', 49.3708, 0.1845),
  ('saintsaens', 49.6844, 1.2568),
  ('santaponsa', 39.5128, 2.4959),
  ('sonparc', 40.0212, 4.1608),
  ('utahbeach', 49.5033, -1.2821)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

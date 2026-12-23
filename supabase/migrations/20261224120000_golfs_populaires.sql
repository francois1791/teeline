-- Vent : golfs populaires chez les moins de 50 ans. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('alwoodley', 53.8640, -1.5121),
  ('barbaroux', 43.4062, 6.1714),
  ('bentham', 54.1276, -2.4997),
  ('braidhills', 55.9149, -3.1917),
  ('broomemanor', 51.5376, -1.7607),
  ('closehousecolt', 54.9879, -1.8116),
  ('donnery', 47.9003, 2.0997),
  ('dunstanburgh', 55.5000, -1.6106),
  ('koelnerchampionship', 50.9661, 6.8455),
  ('landerydclassic', 58.3605, 15.7164),
  ('richmonddukes', 51.4430, -0.2499),
  ('richmondprinces', 51.4469, -0.2494),
  ('saintemaxime', 43.3331, 6.6478),
  ('seilhjaune', 43.6804, 1.3547),
  ('seilhrouge', 43.6840, 1.3520),
  ('sperone', 41.3726, 9.2143),
  ('stgeorgeshill', 51.3467, -0.4491),
  ('thraciancliffs', 43.4159, 28.3032),
  ('wallasey', 53.4279, -3.0802)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

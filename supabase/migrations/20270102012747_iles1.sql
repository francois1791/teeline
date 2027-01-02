-- Baléares et Canaries : 15 parcours. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('abama', 28.1697, -16.7904),
  ('adeje', 28.1145, -16.7537),
  ('amarilla', 28.0282, -16.6168),
  ('anfi', 27.8031, -15.7217),
  ('canyamel', 39.6690, 3.4344),
  ('ibiza', 38.9496, 1.4972),
  ('laspalmas', 28.0310, -15.4629),
  ('maioris', 39.4490, 2.7634),
  ('maspalomas', 27.7513, -15.5883),
  ('palma', 39.5859, 2.7858),
  ('pula', 39.6473, 3.3821),
  ('sonantemest', 39.4719, 2.8328),
  ('sonantemouest', 39.4755, 2.8219),
  ('sonmuntaner', 39.5828, 2.6050),
  ('sontermens', 39.6728, 2.6594)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

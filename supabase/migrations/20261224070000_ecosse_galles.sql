-- Vent : Écosse et pays de Galles, vingt parcours. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('aberdovey', 52.5517, -4.0684),
  ('carnoustie', 56.4935, -2.7272),
  ('castlestuart', 57.5276, -4.1079),
  ('crudenbay', 57.4066, -1.8586),
  ('gleneaglesking', 56.2778, -3.7586),
  ('gullane', 56.0330, -2.8481),
  ('kingsbarns', 56.2995, -2.6413),
  ('muirfield', 56.0458, -2.8218),
  ('nairn', 57.5845, -3.9121),
  ('northberwick', 56.0598, -2.7465),
  ('pennard', 51.5756, -4.0986),
  ('prestwick', 55.5080, -4.6199),
  ('royalaberdeen', 57.1881, -2.0770),
  ('royaldornoch', 57.8885, -4.0142),
  ('royalporthcawl', 51.4958, -3.7273),
  ('royalstdavids', 52.8612, -4.1187),
  ('royaltroon', 55.5254, -4.6373),
  ('standrewsold', 56.3518, -2.8143),
  ('turnberryailsa', 55.3208, -4.8393),
  ('westerngailes', 55.5810, -4.6639)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

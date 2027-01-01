-- Top 20 des pays d'Europe, premier lot : France, Espagne, Portugal. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('aisses', 47.6971, 1.9661),
  ('alcanada', 39.8437, 3.1678),
  ('bordesnew', 47.7293, 1.6594),
  ('bordesold', 47.7322, 1.6826),
  ('correncon', 45.0176, 5.5130),
  ('evian', 46.3919, 6.5644),
  ('gapbayard', 44.6117, 6.0915),
  ('lasbrisas', 36.5054, -4.9689),
  ('pedrena', 43.4436, -3.7615),
  ('phierroabajo', 40.4631, -3.7431),
  ('phierroarriba', 40.4650, -3.7397),
  ('pontedelima', 41.7495, -8.5696),
  ('quintadaria', 37.1550, -7.5657),
  ('quintadecima', 37.1593, -7.5737),
  ('royalobidos', 39.4082, -9.2418),
  ('sanroqueold', 36.2662, -5.3372),
  ('sotogrande', 36.2806, -5.2925),
  ('valcros', 43.1798, 6.2804),
  ('zagaletanew', 36.5425, -5.0345),
  ('zagaletaold', 36.5324, -5.0298)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

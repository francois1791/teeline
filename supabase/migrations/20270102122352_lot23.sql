-- 13 parcours : Islande, Sardaigne, Antilles et Hong Kong. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('clearwaterbay', 22.2728, 114.2971),
  ('grafarholt', 64.1200, -21.7675),
  ('isarenas', 40.0505, 8.4844),
  ('ismolas', 39.0027, 8.9646),
  ('keilir', 64.0579, -21.9971),
  ('korpa', 64.1531, -21.7582),
  ('ksceast', 22.3619, 114.3195),
  ('kscnorth', 22.3722, 114.3112),
  ('kscsouth', 22.3668, 114.3116),
  ('pevero', 41.0992, 9.5472),
  ('saintfrancois', 16.2570, -61.2645),
  ('troisilets', 14.5395, -61.0461),
  ('vestmannaeyjar', 63.4375, -20.2975)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

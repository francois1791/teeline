-- Top 20 des pays d'Europe, neuvième lot : 11 golfs (Belgique, Suède, Grèce, Slovénie, Allemagne). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('bercuit', 50.7227, 4.6760),
  ('empereur', 50.6376, 4.4728),
  ('isabergostra', 57.4451, 13.6624),
  ('navarinodunes', 36.9971, 21.6544),
  ('navarinohills', 36.9187, 21.7313),
  ('otocec', 45.8409, 15.2531),
  ('ravenstein', 50.8159, 4.4907),
  ('sarttilman', 50.5732, 5.5587),
  ('sjobo', 55.6455, 13.6507),
  ('waterloomarache', 50.6920, 4.4550),
  ('weiherhof', 49.4793, 6.8092)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

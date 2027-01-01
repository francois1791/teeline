-- Top 20 des pays d'Europe, sixième lot : 15 parcours (Portugal, Espagne, Autriche, Pays-Bas, Danemark). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('adamstal', 47.9663, 15.8051),
  ('belas', 38.8084, -9.2741),
  ('eindhovensche', 51.3691, 5.4824),
  ('espiche', 37.1228, -8.7541),
  ('gambito', 41.3176, -1.6768),
  ('hetwoold', 51.3675, 5.7666),
  ('hjarbaek', 56.5766, 9.2984),
  ('murhof', 47.2315, 15.3281),
  ('nordvestjysk', 57.0106, 8.5167),
  ('penhalonga', 38.7535, -9.4040),
  ('schonborn', 48.4719, 16.1433),
  ('silkeborg', 56.1734, 9.6371),
  ('stippelberg', 51.5162, 5.7598),
  ('toxandria', 51.5814, 4.8794),
  ('uderns', 47.3186, 11.8569)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

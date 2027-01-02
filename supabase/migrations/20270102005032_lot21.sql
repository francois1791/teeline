-- 15 golfs du Danemark. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('aalborg', 57.0232, 9.7768),
  ('bronderslev', 57.2874, 9.9204),
  ('esbjerg', 55.5675, 8.3335),
  ('helsingor', 56.0488, 12.5759),
  ('himmelbjerg', 56.0926, 9.6243),
  ('holstebroskov', 56.3257, 8.4226),
  ('hvideklit', 57.6189, 10.4243),
  ('laeso', 57.3127, 11.0973),
  ('lyngbygaard', 56.1740, 10.0319),
  ('moen', 54.9850, 12.3496),
  ('royalgolfcenter', 55.6350, 12.5644),
  ('sctknuds', 55.2991, 10.8279),
  ('simons', 55.9724, 12.4862),
  ('soro', 55.3866, 11.5588),
  ('stensballegaard', 55.8654, 9.9412)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

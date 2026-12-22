-- Vent des parcours ajoutés le 22/12 (Pays-Bas, Belgique). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('anderlecht', 50.8224, 4.2639),
  ('bernardus', 51.6667, 5.2224),
  ('cleydael', 51.1418, 4.3577),
  ('damme', 51.2163, 3.3415),
  ('depan', 52.1183, 5.2238),
  ('haagsche', 52.1341, 4.3655),
  ('hilversumsche', 52.1996, 5.2109),
  ('kennemer', 52.3730, 4.5557),
  ('nationalbrussels', 50.8426, 4.5209),
  ('naxhelet', 50.5443, 5.2010),
  ('noordwijkse', 52.2841, 4.4724),
  ('rosendaelsche', 52.0229, 5.9327),
  ('thedutch', 51.8523, 5.0138),
  ('tournetteamericain', 50.6255, 4.2950)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

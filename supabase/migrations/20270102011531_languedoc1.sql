-- Languedoc, Cornouaille et Pléneuf : 11 golfs. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('beziers', 43.3713, 3.3329),
  ('capdagde', 43.2905, 3.4932),
  ('carcassonne', 43.1871, 2.3351),
  ('cornouaille', 47.9055, -3.9698),
  ('fontcaude', 43.6277, 3.8082),
  ('grandemotte', 43.5721, 4.0935),
  ('massane', 43.6445, 4.0026),
  ('nimescampagne', 43.7657, 4.3887),
  ('picsaintloup', 43.6847, 3.8177),
  ('pleneuf', 48.5941, -2.5308),
  ('vacquerolles', 43.8498, 4.3027)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

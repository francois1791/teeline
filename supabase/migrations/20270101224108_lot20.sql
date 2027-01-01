-- Tahiti, Moorea, Colorado, Ommen et Hainaut. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('atimaono', -17.7720, -149.4561),
  ('colorado', -20.8988, 55.4237),
  ('hainaut', 50.5054, 3.9176),
  ('hoogegraven', 52.5462, 6.4480),
  ('moorea', -17.4853, -149.7708)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

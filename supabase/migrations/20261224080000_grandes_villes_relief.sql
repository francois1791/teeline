-- Vent : vingt parcours autour des grandes villes. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('berlinwannsee', 52.4102, 13.1301),
  ('bethemont', 48.9101, 1.9962),
  ('coombehill', 51.4224, -0.2613),
  ('falkenstein', 53.5736, 9.7678),
  ('fregate', 43.1512, 5.7279),
  ('gouverneurbreuil', 45.9681, 4.9312),
  ('gouverneurmontaplan', 45.9709, 4.9401),
  ('hanau', 50.1501, 8.8937),
  ('hofhausen', 50.1115, 8.4616),
  ('llavaneras', 41.5621, 2.4828),
  ('midsurreybarton', 51.4698, -0.3084),
  ('midsurreytaylor', 51.4690, -0.3078),
  ('morfontaine', 49.1465, 2.5993),
  ('nippenburg', 48.8631, 9.0698),
  ('ozoir', 48.7641, 2.6439),
  ('realsevilla', 37.3526, -5.9196),
  ('royalwimbledon', 51.4233, -0.2407),
  ('stolperheideost', 52.6477, 13.2638),
  ('stolperheidewest', 52.6468, 13.2561),
  ('wantzenau', 48.6734, 7.8080)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- Vent des parcours ajoutés le 22/12 (Suède). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('barsebackocean', 55.7946, 12.9469),
  ('barsebackpine', 55.7955, 12.9515),
  ('bastadgamla', 56.4279, 12.7930),
  ('brohofstadium', 59.4972, 17.6360),
  ('falsterbo', 55.3855, 12.8189),
  ('halmstadnorra', 56.6583, 12.7466),
  ('haverdal', 56.7143, 12.7038),
  ('hills', 57.6236, 11.9997),
  ('hookspark', 57.5425, 14.2752),
  ('kristianstadostra', 55.9236, 14.2754),
  ('linkoping', 58.3998, 15.5640),
  ('ljunghusen', 55.3948, 12.9031),
  ('nationallakes', 55.5705, 13.1886),
  ('osterakeroster', 59.4868, 18.2578),
  ('sollentuna', 59.4701, 17.8994),
  ('torekov', 56.4390, 12.6449),
  ('ullna', 59.4927, 18.1531),
  ('vallda', 57.4751, 12.0115),
  ('vasatorpclassic', 56.0525, 12.7937),
  ('vasatorptournament', 56.0531, 12.8003)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

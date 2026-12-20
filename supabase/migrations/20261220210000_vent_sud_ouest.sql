-- Vent des parcours ajoutés le 20/12 (sud-ouest, Touquet, Golf National, Bordeaux-Lac, Saint-Cloud). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('vieilletoulouse', 43.5353, 1.4381),
  ('medocchateaux', 44.9531, -0.7135),
  ('medocvignes', 44.9475, -0.7101),
  ('pau', 43.2953, -0.3998),
  ('artiguelouve', 43.3227, -0.4616),
  ('lourdes', 43.1075, -0.0883),
  ('planchetorte', 45.1390, 1.5049),
  ('arcachon', 44.6403, -1.1658),
  ('saintes', 45.7637, -0.6046),
  ('ariege', 43.0256, 1.4639),
  ('montauban', 44.0461, 1.3407),
  ('albi', 43.9372, 2.1209),
  ('touquetmer', 50.4953, 1.5930),
  ('touquetforet', 50.4954, 1.6011),
  ('albatros', 48.7498, 2.0805),
  ('bordeauxjalle', 44.9100, -0.5681),
  ('bordeauxetangs', 44.9097, -0.5637),
  ('saintcloudvert', 48.8517, 2.1829),
  ('saintcloudjaune', 48.8515, 2.1839)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

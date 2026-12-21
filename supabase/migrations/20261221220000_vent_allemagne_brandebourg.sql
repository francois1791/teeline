-- Vent des parcours ajoutés le 21/12 (Allemagne, Brandebourg : Wilkendorf, Bad Saarow Faldo et Palmer, Seddiner See Süd, Motzener See). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('wilkendorf', 52.6209, 13.9148),
  ('badsaarowfaldo', 52.2439, 14.0212),
  ('badsaarowpalmer', 52.2403, 14.0221),
  ('seddinersud', 52.2809, 13.0389),
  ('motzenersee', 52.2057, 13.5985)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

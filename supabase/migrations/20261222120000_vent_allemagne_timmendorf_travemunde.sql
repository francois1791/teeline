-- Vent des parcours ajoutés le 21/12 (Allemagne, Schleswig-Holstein : Timmendorfer Strand Nord, Travemünde B + C). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('timmendorfnord', 54.0044, 10.7481),
  ('travemundebc', 53.9815, 10.8735)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

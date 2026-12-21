-- Vent des parcours ajoutés le 20/12 au soir (Hardelot, Bondues, Fontainebleau, Nantes, Aix-Marseille, Terre Blanche). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('hardelotpins', 50.6382, 1.6006),
  ('hardelotdunes', 50.6253, 1.6104),
  ('bonduestj', 50.7103, 3.0729),
  ('bondueshawtree', 50.7109, 3.0799),
  ('fontainebleau', 48.3970, 2.6795),
  ('nantes', 47.2921, -1.6945),
  ('aixmarseille', 43.4846, 5.3680),
  ('terreblanchechateau', 43.5994, 6.7236),
  ('terreblancheriou', 43.5961, 6.7300)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

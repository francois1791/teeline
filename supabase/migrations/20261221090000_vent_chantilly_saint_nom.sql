-- Vent des parcours ajoutés le 21/12 au matin (Chantilly Vineuil, Saint-Nom-la-Bretèche Rouge et Bleu). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('chantilly', 49.2078, 2.4833),
  ('saintnomrouge', 48.8493, 2.0277),
  ('saintnombleu', 48.8471, 2.0277)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- La Réunion : 2 golfs. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('bassinbleu', -21.0514, 55.2600),
  ('bourbon', -21.2721, 55.3583)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

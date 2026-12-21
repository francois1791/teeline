-- Vent des parcours ajoutés le 21/12 (Cannes Old Course, Saint-Germain Les Genêts). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('cannesoldcourse', 43.5334, 6.9438),
  ('saintgermaingenets', 48.9159, 2.0580)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

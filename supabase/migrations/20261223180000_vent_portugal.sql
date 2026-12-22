-- Vent des parcours ajoutés le 22/12 (Portugal). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('oldcoursevilamoura', 37.0995, -8.1166),
  ('quintadolagosouth', 37.0474, -8.0222),
  ('comportadunas', 38.2880, -8.7555),
  ('westcliffs', 39.4156, -9.2462),
  ('monterei', 37.2130, -7.5474),
  ('oitavosdunes', 38.7085, -9.4656),
  ('valedoloboocean', 37.0566, -8.0683),
  ('valedoloboroyal', 37.0534, -8.0558),
  ('praiadelrey', 39.3894, -9.2822)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

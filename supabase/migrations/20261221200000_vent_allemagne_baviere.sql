-- Vent des parcours ajoutés le 21/12 (Allemagne, Bavière : Beuerberg, Würzburg, Klingenburg). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('beuerberg', 47.8173, 11.4281),
  ('wurzburg', 49.7430, 9.9392),
  ('klingenburg', 48.3550, 10.4164)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

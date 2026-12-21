-- Vent des parcours ajoutés le 21/12 (Allemagne, Rhénanie-Palatinat : Jakobsberg, Rhein-Wied). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('jakobsberg', 50.2582, 7.6054),
  ('rheinwied', 50.4665, 7.5576)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

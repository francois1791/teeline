-- Vent des parcours ajoutés le 21/12 (Allemagne, Schleswig-Holstein : Budersand, Altenhof). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('budersand', 54.7648, 8.2936),
  ('altenhof', 54.4347, 9.8695)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

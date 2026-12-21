-- Vent du parcours ajouté le 21/12 (Espagne, Catalogne : Camiral Stadium Course). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('camiralstadium', 41.8530, 2.7631)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

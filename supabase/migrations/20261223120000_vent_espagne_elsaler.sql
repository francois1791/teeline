-- Vent du parcours ajouté le 21/12 (Espagne : El Saler). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('elsaler', 39.3188, -0.3020)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

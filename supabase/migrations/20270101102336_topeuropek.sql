-- Top 20 des pays d'Europe, onzième lot : CUBO Ljubljana (Slovénie). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('cubo', 46.1536, 14.4444)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

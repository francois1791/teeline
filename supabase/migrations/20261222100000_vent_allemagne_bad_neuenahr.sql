-- Vent du parcours ajouté le 21/12 (Allemagne, Rhénanie-Palatinat : Bad Neuenahr). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('badneuenahr', 50.5643, 7.1919)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

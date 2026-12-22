-- Vent du parcours ajouté le 21/12 (Allemagne, Bavière : Rohrenfeld). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('rohrenfeld', 48.7251, 11.2636)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- Vent : Abu Dhabi, Rinkven et La Tournette. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('abudhabi', 24.4142, 54.5259),
  ('rinkvennorth', 51.2853, 4.5797),
  ('rinkvensouth', 51.2816, 4.5810),
  ('tournetteanglais', 50.6281, 4.2969)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

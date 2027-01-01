-- Top 20 des pays d'Europe, dixième lot : 3 golfs (Irlande du Nord, Luxembourg). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('belenhaff', 49.7341, 6.2630),
  ('dunluce', 55.2028, -6.6253),
  ('kikuoka', 49.5931, 6.3132),
  ('portrushvalley', 55.2041, -6.6336)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

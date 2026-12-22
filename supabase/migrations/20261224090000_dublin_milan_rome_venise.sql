-- Dublin, Milan, Rome et Venise. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('baltray', 53.7391, -6.2575),
  ('bogognobonora', 45.6538, 8.5329),
  ('castelgandolfo', 41.7332, 12.6241),
  ('druidsglen', 53.0962, -6.0769),
  ('golfvenezia', 45.3441, 12.3194),
  ('lerobinie', 45.6434, 8.8745),
  ('parcomedici', 41.8138, 12.4088),
  ('portmarnocklinks', 53.4229, -6.1265),
  ('royaldublin', 53.3634, -6.1611),
  ('theisland', 53.4614, -6.1371),
  ('tolcinasco', 45.3617, 9.1830)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

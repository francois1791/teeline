-- Top 20 des pays d'Europe, septième lot : 12 parcours (Autriche, Portugal, Espagne, Belgique, Pays de Galles, Angleterre). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('achensee', 47.4359, 11.6877),
  ('calvia', 39.4921, 2.5124),
  ('koksijde', 51.1110, 2.6977),
  ('luftenberg', 48.2721, 14.4175),
  ('ombria', 37.1888, -8.0073),
  ('royalostend', 51.2647, 3.0030),
  ('royalzoute', 51.3449, 3.3026),
  ('schladming', 47.4088, 13.7439),
  ('seafordhead', 50.7636, 0.1184),
  ('sterngartl', 48.4863, 14.2516),
  ('valelake', 51.4983, -3.3812),
  ('wilderkaiser', 47.5187, 12.3048)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

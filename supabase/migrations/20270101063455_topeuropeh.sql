-- Top 20 des pays d'Europe, huitième lot : 15 golfs (Irlande, Turquie, Allemagne, Suisse, Belgique, Portugal). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('amendoeira', 37.1446, -8.3620),
  ('bonmont', 46.4025, 6.1542),
  ('bunclody', 52.6620, -6.6658),
  ('carnehackett', 54.2267, -10.0404),
  ('connemara', 53.4224, -10.1411),
  ('cullinanaspendos', 36.8660, 30.9726),
  ('cullinanolympos', 36.8605, 30.9676),
  ('headfortnew', 53.7325, -6.8535),
  ('kclubnorth', 53.3099, -6.6259),
  ('killeencastle', 53.5354, -6.5923),
  ('mountjuliet', 52.5258, -7.1881),
  ('oudenaarde', 50.8237, 3.5569),
  ('rosapennasandy', 55.1787, -7.8175),
  ('rosapennatom', 55.1794, -7.8188),
  ('rosslare', 52.2918, -6.3918),
  ('westpfalz', 49.2536, 7.5296),
  ('worthsee', 48.0807, 11.2183)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

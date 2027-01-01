-- Top 20 des pays d'Europe, douzième lot : 5 golfs (Italie, Belgique). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('albenza', 45.7448, 9.5651),
  ('antognolla', 43.2307, 12.3390),
  ('carimate', 45.7096, 9.1106),
  ('garlenda', 44.0334, 8.1139),
  ('hulencourt', 50.6376, 4.3947)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

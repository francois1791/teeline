-- Son Servera, Costa Teguise, Las Américas, Salinas et Fuerteventura. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('fuerteventura', 28.3888, -13.8711),
  ('lasamericas', 28.0624, -16.7203),
  ('salinas', 28.3803, -13.8723),
  ('sonservera', 39.6406, 3.4118),
  ('teguise', 29.0026, -13.5240)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

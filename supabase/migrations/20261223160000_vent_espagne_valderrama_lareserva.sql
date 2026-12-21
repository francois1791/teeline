-- Vent des parcours ajoutés le 21/12 (Espagne : Valderrama, La Reserva). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('valderrama', 36.2856, -5.3299),
  ('lareservasotogrande', 36.2948, -5.3283)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

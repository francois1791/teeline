-- Vent des parcours ajoutés le 21/12 (Allemagne, Mecklembourg-Poméranie-Occidentale : WINSTONlinks, WINSTONopen). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('winstonlinks', 53.6522, 11.5885),
  ('winstonopen', 53.6532, 11.5976)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

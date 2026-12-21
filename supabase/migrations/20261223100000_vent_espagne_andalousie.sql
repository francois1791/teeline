-- Vent des parcours ajoutés le 21/12 (Espagne : Los Naranjos, Finca Cortesín, La Cala Asia, América et Europa). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('losnaranjos', 36.5101, -4.9793),
  ('fincacortesin', 36.3983, -5.2246),
  ('lacalaasia', 36.5398, -4.7168),
  ('lacalaamerica', 36.5408, -4.7277),
  ('lacalaeuropa', 36.5460, -4.7230)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

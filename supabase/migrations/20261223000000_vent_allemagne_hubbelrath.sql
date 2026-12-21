-- Vent du parcours ajouté le 21/12 (Allemagne, Rhénanie-du-Nord-Westphalie : Hubbelrath Ost). Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('hubbelrathost', 51.2597, 6.9292)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

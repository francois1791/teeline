-- Top 20 des pays d'Europe, troisième lot : Écosse, Pays de Galles, Angleterre, Irlande du Nord, Suède, Danemark. Écrit par outils/parcours/vent_sql.py.
insert into public.vent (parcours, lat, lon) values
  ('ardglass', 54.2531, -5.6122),
  ('castlerock', 55.1634, -6.7734),
  ('celticmontgomerie', 51.6130, -2.9204),
  ('celticromanroad', 51.6063, -2.9366),
  ('celtictwentyten', 51.6211, -2.9232),
  ('dundonaldlinks', 55.5851, -4.6566),
  ('galgorm', 54.8518, -6.3124),
  ('herrljunga', 58.0451, 13.0923),
  ('ledreborg', 55.6124, 11.9387),
  ('lemvig', 56.5603, 8.2878),
  ('malone', 54.5382, -5.9751),
  ('mariagerfjord', 56.6878, 10.1120),
  ('mariboso', 54.7657, 11.5261),
  ('panmure', 56.4916, -2.7690),
  ('portstewart', 55.1677, -6.7324),
  ('romeleasen', 55.5929, 13.5217),
  ('royalliverpool', 53.3822, -3.1903),
  ('sand', 57.8515, 14.0380),
  ('skogaby', 56.5406, 13.1735),
  ('trehoje', 56.1963, 8.6857)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

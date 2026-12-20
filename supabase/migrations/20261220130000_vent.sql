-- Tee Line : le vent passe par la base (20 décembre 2026).
-- Avant : chaque téléphone appelait Open-Meteo, dont l'offre gratuite est réservée aux usages non commerciaux.
-- Maintenant : la base demande le vent à MET Norway (institut météorologique norvégien, données sous licence
-- CC BY 4.0, usage commercial permis) pour chaque parcours, et l'app lit la table « vent ».
-- MET Norway demande trois choses, respectées ici : ne pas l'appeler depuis les téléphones mais depuis un
-- serveur, s'annoncer (en-tête User-Agent), et ne redemander que ce qui a changé (en-tête If-Modified-Since).
-- Conditions : https://api.met.no/doc/TermsOfService
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. pg_net : l'outil de Supabase qui laisse la base faire des requêtes web (schéma « net »)
do $$ begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_net indisponible : le vent ne sera pas relevé (%)', sqlerrm;
end $$;

-- 2. Une ligne par parcours. previsions = [[heure en secondes Unix, vitesse en km/h, direction d'où vient le vent en degrés], …]
create table if not exists public.vent (
  parcours    text primary key,
  lat         numeric(7,4) not null,   -- 4 décimales au plus : règle de MET Norway
  lon         numeric(7,4) not null,
  previsions  jsonb not null default '[]'::jsonb,
  maj         timestamptz,             -- dernières prévisions reçues
  modifie     text,                    -- en-tête Last-Modified de la dernière réponse
  demande     bigint,                  -- requête en attente de réponse
  demande_le  timestamptz              -- heure de la dernière requête
);
alter table public.vent enable row level security;
drop policy if exists "vent: lecture libre" on public.vent;
create policy "vent: lecture libre" on public.vent for select to anon, authenticated using (true);
revoke all on public.vent from anon, authenticated;
grant select (parcours, previsions, maj) on public.vent to anon, authenticated;

-- 3. Les parcours de l'app (centre de chaque parcours). Pour un nouveau golf : ajouter sa ligne dans une
--    nouvelle migration (python3 outils/parcours/vent_sql.py écrit la liste complète).
insert into public.vent (parcours, lat, lon) values
  ('phare',        43.4922,  -1.5441),
  ('ilbarritz',    43.4581,  -1.5762),
  ('chiberta',     43.5129,  -1.5263),
  ('imperatrice',  43.5074,  -1.5260),
  ('arcangues',    43.4363,  -1.5225),
  ('hossegor',     43.6590,  -1.4150),
  ('seignosse',    43.6917,  -1.4138),
  ('moliets',      43.8443,  -1.3863),
  ('airial',       43.8474,  -1.3761),
  ('chantaco',     43.3817,  -1.6343),
  ('makila',       43.4401,  -1.4862),
  ('souraide',     43.3581,  -1.4794),
  ('pinsolle',     43.7705,  -1.4059),
  ('heritage',    -20.4998,  57.4117),
  ('montchoisy',  -20.0267,  57.5652),
  ('anahita',     -20.2785,  57.7895),
  ('ileauxcerfs', -20.2735,  57.8026)
on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;

-- 4. Le relais. À chaque passage : ranger les réponses arrivées, puis redemander les parcours dont les
--    prévisions ont plus de 55 minutes (18 au plus par passage : MET Norway limite à 20 requêtes par seconde).
create or replace function public.vent_tourner() returns void
language plpgsql set search_path = public as $$
declare
  r record;
  p jsonb;
begin
  -- a. les réponses arrivées
  for r in
    select v.parcours, a.status_code, a.content, a.headers
    from public.vent v join net._http_response a on a.id = v.demande
  loop
    p := null;
    if r.status_code = 200 then
      begin
        select jsonb_agg(jsonb_build_array(
                 extract(epoch from (e->>'time')::timestamptz)::bigint,
                 round((e#>>'{data,instant,details,wind_speed}')::numeric * 3.6, 1),          -- m/s → km/h
                 round((e#>>'{data,instant,details,wind_from_direction}')::numeric))
               order by (e->>'time')::timestamptz)
          into p
          from jsonb_array_elements(r.content::jsonb #> '{properties,timeseries}') e
         where (e->>'time')::timestamptz < now() + interval '48 hours'
           and (e#>>'{data,instant,details,wind_speed}') is not null
           and (e#>>'{data,instant,details,wind_from_direction}') is not null;
      exception when others then
        p := null;  -- réponse illisible : on garde les prévisions déjà là
      end;
    end if;
    if p is not null and jsonb_array_length(p) > 0 then
      update public.vent
         set previsions = p, maj = now(), demande = null,
             modifie = (select h.value from jsonb_each_text(coalesce(r.headers, '{}'::jsonb)) h
                         where lower(h.key) = 'last-modified' limit 1)
       where parcours = r.parcours;
    else
      -- 304 (rien de neuf chez MET Norway), erreur ou délai dépassé : les prévisions déjà là restent
      update public.vent set demande = null where parcours = r.parcours;
    end if;
  end loop;

  -- b. une requête restée sans réponse depuis 30 minutes est oubliée
  update public.vent set demande = null where demande is not null and demande_le < now() - interval '30 minutes';

  -- c. redemander ce qui date
  for r in
    select parcours, lat, lon, modifie, previsions from public.vent
     where demande is null and (demande_le is null or demande_le < now() - interval '55 minutes')
     order by demande_le nulls first, parcours
     limit 18
  loop
    update public.vent
       set demande_le = now(),
           demande = net.http_get(
             url := format('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=%s&lon=%s', r.lat, r.lon),
             headers := jsonb_strip_nulls(jsonb_build_object(
               'User-Agent', 'TeeLine/1.0 https://teeline.eu',
               -- sans prévisions en stock, on redemande tout ; sinon seulement ce qui a changé
               'If-Modified-Since', case when jsonb_array_length(r.previsions) > 0 then r.modifie end)),
             timeout_milliseconds := 10000)
     where parcours = r.parcours;
  end loop;
end $$;
revoke all on function public.vent_tourner() from public, anon, authenticated;

-- 5. Toutes les 10 minutes (chaque parcours n'est redemandé qu'une fois par heure), et le journal des
--    tâches planifiées est vidé chaque nuit de ce qui a plus de 7 jours (il ne se vide pas tout seul).
do $$ begin
  perform cron.schedule('tee-vent', '3-59/10 * * * *', 'select public.vent_tourner()');
  perform cron.schedule('tee-purger-journal', '47 4 * * *',
    'delete from cron.job_run_details where end_time < now() - interval ''7 days''');
exception when others then
  raise notice 'pg_cron indisponible : vent à relever à la main (select public.vent_tourner()) (%)', sqlerrm;
end $$;

-- 6. Premier relevé tout de suite (les requêtes partent à la fin de la migration)
do $$ begin
  perform public.vent_tourner();
exception when others then
  raise notice 'premier relevé du vent impossible (%)', sqlerrm;
end $$;

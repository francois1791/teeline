-- Tee Line : ce qu'il faut pour relire une partie des années après (demande de francois, 2027-01-01, pour la v1).
-- parties.par : le par de chaque trou le jour où elle a été jouée (trou 1 en premier, comme scores). Une carte corrigée plus tard ne change plus son résultat.
-- parties.carte : le numéro de la carte lue par le téléphone (beta/empreinte.js) ; « git cat-file -p <numéro> », dans le dépôt, la rend.
-- parties.app : la version de l'app au départ de la partie.
-- coups.cle : le numéro du coup, créé dans le téléphone, unique dans sa partie. coups.id change à chaque envoi (tous les coups sont réécrits), celui-ci jamais :
-- c'est lui qu'il faudra citer pour attacher quelque chose à un coup (un swing de la montre).
-- Dans la fonction, seules ces quatre colonnes s'ajoutent par rapport à 20270101170000. Les parties déjà rangées ne sont pas touchées, une app d'avant reste servie.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

alter table public.parties
  add column if not exists par smallint[],
  add column if not exists carte text,
  add column if not exists app text;
alter table public.coups
  add column if not exists cle text;

create or replace function public.enregistrer_partie(p jsonb, c jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  pid uuid := (p->>'id')::uuid;
  clubs_ok boolean := not public.suis_anonyme();  -- choix du club : tous les membres, pas les invités
  v_neuve text := left(p->>'version', 40);        -- la version que le téléphone envoie (vide : app d'avant ce changement)
  v_ici text;                                     -- celle que le serveur garde
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  -- garde-fous : une partie raisonnable (18 trous, pénalités et drops compris)
  if jsonb_typeof(coalesce(c, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(c, '[]'::jsonb)) > 600 then
    raise exception 'trop de coups' using errcode = '22023';
  end if;
  if pg_column_size(p) > 4000 then raise exception 'partie trop grosse' using errcode = '22023'; end if;
  if exists (select 1 from public.parties where id = pid and joueur <> auth.uid()) then
    raise exception 'partie d''un autre joueur';
  end if;
  -- Le téléphone dit ce qu'il sait du serveur (p.connues). Si la version gardée ici n'en fait pas partie, un autre appareil a écrit depuis : on ne remplace rien.
  select version into v_ici from public.parties where id = pid for update;
  if v_neuve is not null and v_ici is not null and v_ici <> v_neuve and not coalesce(p->'connues', '[]'::jsonb) ? v_ici then
    return 'autre';
  end if;
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores, maj, version, par, carte, app)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int,
          (select array_agg(v::smallint order by i) from jsonb_array_elements_text(coalesce(p->'scores','[]'::jsonb)) with ordinality s(v, i)),
          now(), v_neuve,
          case when jsonb_typeof(p->'par') = 'array' then
            (select array_agg(v::smallint order by i) from jsonb_array_elements_text(p->'par') with ordinality s(v, i)) end,
          left(p->>'carte', 40), left(p->>'app', 80))
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, scores = excluded.scores, maj = now(), version = excluded.version,
    -- notés au départ de la partie : un envoi qui ne les a pas ne les efface pas
    par = coalesce(excluded.par, t.par), carte = coalesce(excluded.carte, t.carte), app = coalesce(excluded.app, t.app);
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres, joue_le, sur_place,
                            precision_m, depart_lat, depart_lon, depart_precision_m, motif, cle)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         (x->>'metres')::int,
         coalesce((x->>'joue_le')::timestamptz, now()),
         (x->>'sur_place')::boolean,
         case when x->>'precision_m' is not null then least(greatest((x->>'precision_m')::numeric, 0), 9999)::smallint end,
         (x->>'depart_lat')::double precision, (x->>'depart_lon')::double precision,
         case when x->>'depart_precision_m' is not null then least(greatest((x->>'depart_precision_m')::numeric, 0), 9999)::smallint end,
         case when x->>'motif' in ('hors', 'perdue', 'zone', 'injouable') then x->>'motif' end,
         left(x->>'cle', 20)
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
  return 'ok';
end $$;
revoke all on function public.enregistrer_partie(jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_partie(jsonb, jsonb) to authenticated;

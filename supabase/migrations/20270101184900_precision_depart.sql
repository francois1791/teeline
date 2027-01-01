-- Tee Line : quatre informations de plus par coup (demande de francois, 2027-01-01, pour la v1).
-- precision_m : à combien de mètres près le GPS donnait la place de la balle. Vide : place posée ou déplacée au doigt, signal perdu,
-- balle dans le trou (place du drapeau de la carte), pénalité, coup d'avant ce changement.
-- depart_lat, depart_lon, depart_precision_m : seulement sur le premier coup d'un trou, l'endroit d'où le joueur l'a vraiment joué, vu par le GPS.
-- Vide : le GPS ne l'a pas vu au départ ; la distance se compte alors depuis le repère de la carte, comme avant.
-- motif : pourquoi une pénalité, choisi par le joueur : hors, perdue, zone, injouable. Sur la pénalité, et sur la balle perdue qui va avec ; compter sur genre = 'penalite'.
-- Le putter noté seul sur le green passe par la colonne club, déjà là.
-- Dans la fonction, seules ces cinq colonnes s'ajoutent par rapport à 20270101160000. Les parties déjà rangées ne sont pas touchées.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

alter table public.coups
  add column if not exists precision_m smallint,
  add column if not exists depart_lat double precision,
  add column if not exists depart_lon double precision,
  add column if not exists depart_precision_m smallint,
  add column if not exists motif text;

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
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores, maj, version)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int,
          (select array_agg(v::smallint order by i) from jsonb_array_elements_text(coalesce(p->'scores','[]'::jsonb)) with ordinality s(v, i)),
          now(), v_neuve)
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, scores = excluded.scores, maj = now(), version = excluded.version;
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres, joue_le, sur_place,
                            precision_m, depart_lat, depart_lon, depart_precision_m, motif)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         (x->>'metres')::int,
         coalesce((x->>'joue_le')::timestamptz, now()),
         (x->>'sur_place')::boolean,
         case when x->>'precision_m' is not null then least(greatest((x->>'precision_m')::numeric, 0), 9999)::smallint end,
         (x->>'depart_lat')::double precision, (x->>'depart_lon')::double precision,
         case when x->>'depart_precision_m' is not null then least(greatest((x->>'depart_precision_m')::numeric, 0), 9999)::smallint end,
         case when x->>'motif' in ('hors', 'perdue', 'zone', 'injouable') then x->>'motif' end
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
  return 'ok';
end $$;
revoke all on function public.enregistrer_partie(jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_partie(jsonb, jsonb) to authenticated;

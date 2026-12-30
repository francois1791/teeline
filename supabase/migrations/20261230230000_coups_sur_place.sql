-- Tee Line : savoir si un coup a été joué sur le golf (demande de francois, 2026-12-30, pour le futur classement).
-- Une partie peut se jouer de chez soi, balle posée au doigt (lot 175) : rien ne la distinguait d'une vraie.
-- sur_place : vrai, le GPS suivait le joueur sur le golf ; faux, il le voyait ailleurs ; vide, on ne sait pas
-- (GPS refusé ou muet, coup noté avant ce changement, version de l'app qui ne l'envoie pas).
-- Dans la fonction, seule la colonne sur_place s'ajoute par rapport à 20261223220000. Les parties déjà rangées ne sont pas touchées.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

alter table public.coups add column if not exists sur_place boolean;

create or replace function public.enregistrer_partie(p jsonb, c jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  pid uuid := (p->>'id')::uuid;
  clubs_ok boolean := not public.suis_anonyme();  -- choix du club : tous les membres, pas les invités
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
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores, maj)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int,
          (select array_agg(v::smallint order by i) from jsonb_array_elements_text(coalesce(p->'scores','[]'::jsonb)) with ordinality s(v, i)),
          now())
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, scores = excluded.scores, maj = now();
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres, joue_le, sur_place)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         (x->>'metres')::int,
         coalesce((x->>'joue_le')::timestamptz, now()),
         (x->>'sur_place')::boolean
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
end $$;
revoke all on function public.enregistrer_partie(jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_partie(jsonb, jsonb) to authenticated;

-- « Signaler un problème » arrive aussi par email sur contact@teeline.eu (demande de francois, 22/12/2026).
-- Un message écrit dans public.retours appelle la fonction « signaler » (supabase/functions/signaler), qui envoie l'email.
-- Le message reste dans l'Espace master, email ou pas. Peut être rejouée sans risque.

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'retours' and column_name = 'envoye_le') then
    alter table public.retours add column envoye_le timestamptz;
    update public.retours set envoye_le = now(); -- les anciens messages ne partent pas
  end if;
end $$;

-- demande l'envoi d'un message ; une panne ici ne doit jamais empêcher le joueur d'écrire
create or replace function public.retour_demander(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://pprrexxjizskuwvkaoar.supabase.co/functions/v1/signaler',
    body := jsonb_build_object('id', p_id),
    timeout_milliseconds := 30000);
exception when others then
  raise warning 'email du retour % non demandé : %', p_id, sqlerrm;
end $$;

create or replace function public.retour_ecrit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.retour_demander(new.id);
  return new;
end $$;
drop trigger if exists retour_ecrit on public.retours;
create trigger retour_ecrit after insert on public.retours for each row execute function public.retour_ecrit();

-- la fonction « signaler » prend un message (une seule fois), et le rend si l'envoi rate.
-- Au-delà de 10 messages d'un même joueur en 24 h, plus d'email : ils se lisent dans l'Espace master.
create or replace function public.retour_prendre(p_id uuid)
returns table (texte text, contexte text, pseudo text, email text)
language sql volatile security definer set search_path = '' as $$
  with pris as (
    update public.retours r set envoye_le = now()
     where r.id = p_id and r.envoye_le is null
       and (select count(*) from public.retours x
             where x.auteur = r.auteur and x.envoye_le > now() - interval '24 hours') < 10
    returning r.auteur, r.texte, r.contexte)
  select pris.texte, pris.contexte, p.pseudo, u.email::text
    from pris left join public.profils p on p.id = pris.auteur left join auth.users u on u.id = pris.auteur;
$$;
create or replace function public.retour_rendre(p_id uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update public.retours set envoye_le = null where id = p_id;
$$;

-- réessaie tous les quarts d'heure, pendant deux jours, ce qui n'est pas parti
create or replace function public.retours_relancer() returns void
language sql volatile security definer set search_path = '' as $$
  select public.retour_demander(id) from public.retours
   where envoye_le is null and cree_le between now() - interval '2 days' and now() - interval '2 minutes'
   order by cree_le limit 10;
$$;

revoke all on function public.retour_demander(uuid), public.retour_ecrit(), public.retour_prendre(uuid),
  public.retour_rendre(uuid), public.retours_relancer() from public, anon, authenticated;
grant execute on function public.retour_prendre(uuid), public.retour_rendre(uuid) to service_role;

do $$
begin
  perform cron.schedule('tee-retours', '*/15 * * * *', 'select public.retours_relancer();');
exception when others then
  raise notice 'pg_cron indisponible : pas de nouvel essai automatique (%)', sqlerrm;
end $$;

-- Dataservice Condutor Enterprise 6.0.2
-- Share links require the exact authorized recipient email (normalized).
-- Applied to Supabase project xacuawtdrdqjoyxmkykg on 08/12/2026.
-- No global Auth settings, unrelated tables, buckets, or other apps are changed.

alter table public.dc5_shares
  add column if not exists recipient_email text;

alter table public.dc5_shares
  drop constraint if exists dc5_shares_recipient_email_format;

alter table public.dc5_shares
  add constraint dc5_shares_recipient_email_format
  check (
    recipient_email is null
    or (
      recipient_email = lower(btrim(recipient_email))
      and length(recipient_email) between 6 and 254
      and recipient_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    )
  ) not valid;

-- Invalidate every legacy share that is still usable before switching the consume contract.
update public.dc5_shares
   set revoked_at = now()
 where revoked_at is null
   and expires_at > now()
   and used_downloads < max_downloads;

drop function if exists public.dc5_consume_share(text);

create function public.dc5_consume_share(p_hash text, p_email text)
returns table(storage_path text, display_name text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v public.dc5_shares%rowtype;
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if p_hash is null
     or p_hash !~ '^[a-f0-9]{64}$'
     or length(v_email) < 6
     or length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    return;
  end if;

  select *
    into v
    from public.dc5_shares
   where token_hash = p_hash
   for update;

  if not found
     or v.revoked_at is not null
     or v.expires_at <= now()
     or v.used_downloads >= v.max_downloads
     or v.recipient_email is null
     or lower(btrim(v.recipient_email)) <> v_email then
    return;
  end if;

  if not exists (
       select 1
         from public.dc5_members m
        where m.user_id = v.created_by
          and m.workspace_id = v.workspace_id
          and m.active
          and m.role in ('owner', 'admin', 'editor')
     )
     or not exists (
       select 1
         from public.dc5_files f
        where f.id = v.file_id
          and f.workspace_id = v.workspace_id
          and f.status = 'active'
     ) then
    return;
  end if;

  update public.dc5_shares
     set used_downloads = used_downloads + 1
   where id = v.id;

  insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
  values (v.workspace_id, null, 'share.download', v.file_id, v.id::text);

  return query
    select f.storage_path, f.display_name
      from public.dc5_files f
     where f.id = v.file_id;
end;
$function$;

revoke all on function public.dc5_consume_share(text, text) from public, anon, authenticated;
grant execute on function public.dc5_consume_share(text, text) to service_role;

comment on column public.dc5_shares.recipient_email is
  'E-mail autorizado para o compartilhamento; comparação normalizada no consumo. Não comprova posse da caixa postal.';

notify pgrst, 'reload schema';

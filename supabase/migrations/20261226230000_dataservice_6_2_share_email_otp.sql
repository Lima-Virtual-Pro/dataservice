-- Dataservice Condutor Enterprise 6.2.0
-- OTP por e-mail no acesso a arquivo compartilhado.
-- O código nunca é gravado em texto puro: a Edge Function dc5-share grava
-- somente HMAC-SHA256(chave secreta do servidor, hash do token do link|e-mail|código).
-- Validade de 10 minutos, uso único, máximo de 5 tentativas por código,
-- reenvio com espera mínima de 60 segundos e no máximo 5 códigos por hora
-- e por link. Nenhuma configuração global de Auth é alterada.
-- ORDEM DE ATIVAÇÃO: executar este SQL, depois implantar a nova dc5-share
-- (com os segredos de envio de e-mail) e só então testar o download.
-- Ao remover a RPC antiga de consumo, links compartilhados só voltam a
-- baixar pela nova função, já com OTP (falha fechada, sem bypass).

create table if not exists public.dc5_share_otps (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.dc5_shares(id) on delete cascade,
  recipient_email text not null check (
    recipient_email = lower(btrim(recipient_email))
    and length(recipient_email) between 6 and 254
    and recipient_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  code_hash text not null check (code_hash ~ '^[a-f0-9]{64}$'),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts between 1 and 10),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  invalidated_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists dc5_share_otps_share_created_idx
  on public.dc5_share_otps (share_id, created_at desc);

create index if not exists dc5_share_otps_expires_idx
  on public.dc5_share_otps (expires_at);

alter table public.dc5_share_otps enable row level security;

revoke all on table public.dc5_share_otps from public, anon, authenticated;
grant select, insert, update, delete on table public.dc5_share_otps to service_role;

comment on table public.dc5_share_otps is
  'Códigos OTP de uso único para download compartilhado. Somente hash HMAC; nunca o código em texto puro. Sem policies: acesso apenas via service_role (Edge Function).';

-- Emissão de código. Retorna status interno para a Edge Function; a resposta
-- ao visitante é genérica e não confirma se o e-mail é o autorizado.
create or replace function public.dc5_request_share_otp(
  p_token_hash text,
  p_email text,
  p_code_hash text
)
returns table(status text, otp_id uuid, share_id uuid)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v public.dc5_shares%rowtype;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_otp_id uuid;
begin
  if p_token_hash is null
     or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_code_hash is null
     or p_code_hash !~ '^[a-f0-9]{64}$'
     or length(v_email) < 6
     or length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    return query select 'invalid'::text, null::uuid, null::uuid;
    return;
  end if;

  select *
    into v
    from public.dc5_shares
   where token_hash = p_token_hash
   for update;

  if not found
     or v.revoked_at is not null
     or v.expires_at <= now()
     or v.used_downloads >= v.max_downloads
     or v.recipient_email is null
     or lower(btrim(v.recipient_email)) <> v_email then
    return query select 'invalid'::text, null::uuid, null::uuid;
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
    return query select 'invalid'::text, null::uuid, null::uuid;
    return;
  end if;

  if exists (
       select 1
         from public.dc5_share_otps o
        where o.share_id = v.id
          and o.created_at > now() - interval '60 seconds'
     ) then
    return query select 'cooldown'::text, null::uuid, v.id;
    return;
  end if;

  if (select count(*)
        from public.dc5_share_otps o
       where o.share_id = v.id
         and o.created_at > now() - interval '1 hour') >= 5 then
    return query select 'limited'::text, null::uuid, v.id;
    return;
  end if;

  update public.dc5_share_otps o
     set invalidated_at = now()
   where o.share_id = v.id
     and o.consumed_at is null
     and o.invalidated_at is null;

  insert into public.dc5_share_otps(
    share_id, recipient_email, code_hash, max_attempts, expires_at
  )
  values (
    v.id, v_email, p_code_hash, 5, now() + interval '10 minutes'
  )
  returning id into v_otp_id;

  insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
  values (v.workspace_id, null, 'share.otp_requested', v.file_id, v.id::text);

  delete from public.dc5_share_otps o
   where o.share_id = v.id
     and o.created_at < now() - interval '7 days';

  return query select 'ok'::text, v_otp_id, v.id;
end;
$function$;

revoke all on function public.dc5_request_share_otp(text, text, text)
  from public, anon, authenticated;
grant execute on function public.dc5_request_share_otp(text, text, text)
  to service_role;

-- Invalidação quando o envio do e-mail falha, para não deixar código válido
-- que o destinatário nunca recebeu.
create or replace function public.dc5_invalidate_share_otp(p_otp_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_share_id uuid;
  v_workspace_id uuid;
  v_file_id uuid;
begin
  update public.dc5_share_otps o
     set invalidated_at = now()
    from public.dc5_shares s
   where o.id = p_otp_id
     and o.consumed_at is null
     and o.invalidated_at is null
     and s.id = o.share_id
  returning o.share_id, s.workspace_id, s.file_id
       into v_share_id, v_workspace_id, v_file_id;

  if v_share_id is null then
    return false;
  end if;

  insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
  values (v_workspace_id, null, 'share.otp_send_failed', v_file_id, v_share_id::text);

  return true;
end;
$function$;

revoke all on function public.dc5_invalidate_share_otp(uuid)
  from public, anon, authenticated;
grant execute on function public.dc5_invalidate_share_otp(uuid)
  to service_role;

-- Consumo com OTP. A RPC antiga (hash + e-mail, sem código) é removida para
-- que nenhum caminho antigo libere o arquivo sem comprovar posse da caixa
-- postal. Tentativas erradas incrementam o contador e são auditadas sem
-- expor o código; o retorno de status é interno à Edge Function.
drop function if exists public.dc5_consume_share(text, text);

create function public.dc5_consume_share(
  p_hash text,
  p_email text,
  p_code_hash text
)
returns table(status text, storage_path text, display_name text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v public.dc5_shares%rowtype;
  o public.dc5_share_otps%rowtype;
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if p_hash is null
     or p_hash !~ '^[a-f0-9]{64}$'
     or p_code_hash is null
     or p_code_hash !~ '^[a-f0-9]{64}$'
     or length(v_email) < 6
     or length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    return query select 'invalid'::text, null::text, null::text;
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
    return query select 'invalid'::text, null::text, null::text;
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
    return query select 'invalid'::text, null::text, null::text;
    return;
  end if;

  select t.*
    into o
    from public.dc5_share_otps t
   where t.share_id = v.id
     and t.recipient_email = v_email
     and t.consumed_at is null
     and t.invalidated_at is null
   order by t.created_at desc
   limit 1
   for update;

  if not found then
    if exists (
         select 1
           from public.dc5_share_otps x
          where x.share_id = v.id
            and x.code_hash = p_code_hash
            and x.consumed_at is not null
       ) then
      insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
      values (v.workspace_id, null, 'share.otp_verify_failed', v.file_id,
              v.id::text || ':reused');
    end if;
    return query select 'invalid'::text, null::text, null::text;
    return;
  end if;

  if o.expires_at <= now() then
    insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
    values (v.workspace_id, null, 'share.otp_verify_failed', v.file_id,
            v.id::text || ':expired');
    return query select 'expired'::text, null::text, null::text;
    return;
  end if;

  if o.attempts >= o.max_attempts then
    insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
    values (v.workspace_id, null, 'share.otp_verify_failed', v.file_id,
            v.id::text || ':locked');
    return query select 'locked'::text, null::text, null::text;
    return;
  end if;

  if o.code_hash <> p_code_hash then
    update public.dc5_share_otps t
       set attempts = t.attempts + 1
     where t.id = o.id;
    insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
    values (v.workspace_id, null, 'share.otp_verify_failed', v.file_id,
            v.id::text || ':wrong_code');
    return query select 'invalid'::text, null::text, null::text;
    return;
  end if;

  update public.dc5_share_otps t
     set consumed_at = now()
   where t.id = o.id;

  update public.dc5_shares s
     set used_downloads = s.used_downloads + 1
   where s.id = v.id;

  insert into public.dc5_audit(workspace_id, actor, action, item_id, detail)
  values (v.workspace_id, null, 'share.download', v.file_id, v.id::text);

  return query
    select 'ok'::text, f.storage_path, f.display_name
      from public.dc5_files f
     where f.id = v.file_id;
end;
$function$;

revoke all on function public.dc5_consume_share(text, text, text)
  from public, anon, authenticated;
grant execute on function public.dc5_consume_share(text, text, text)
  to service_role;

comment on column public.dc5_shares.recipient_email is
  'E-mail autorizado para o compartilhamento. Desde a 6.2.0 o download exige código OTP enviado a esse endereço, comprovando posse da caixa postal.';

notify pgrst, 'reload schema';

-- Dataservice Condutor Enterprise 6.0.1
-- Patch applied to Supabase project xacuawtdrdqjoyxmkykg on 08/12/2026.
-- Safe to re-run: functions are created/replaced and grants are reapplied.
-- No tables, bucket settings, global Auth settings, or other applications are changed.

create or replace function dc5_private.list_workspace_members(p_workspace_id uuid)
returns table (
  user_id uuid,
  email text,
  role text,
  active boolean,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_actor_role text;
begin
  if auth.uid() is null then
    raise exception 'Sessão não autenticada.' using errcode = '42501';
  end if;

  v_actor_role := dc5_private.member_role(p_workspace_id);
  if v_actor_role is null or v_actor_role not in ('owner', 'admin') then
    raise exception 'Apenas proprietário ou administrador pode consultar os e-mails da equipe.'
      using errcode = '42501';
  end if;

  return query
    select m.user_id, u.email::text, m.role, m.active, m.joined_at
    from public.dc5_members m
    join auth.users u on u.id = m.user_id
    where m.workspace_id = p_workspace_id
    order by
      case m.role when 'owner' then 0 when 'admin' then 1 when 'editor' then 2 else 3 end,
      lower(u.email);
end;
$function$;

create or replace function dc5_private.add_workspace_member_by_email(
  p_workspace_id uuid,
  p_email text,
  p_role text
)
returns table (
  user_id uuid,
  email text,
  role text,
  active boolean,
  joined_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_id uuid := auth.uid();
  v_actor_role text;
  v_target_user_id uuid;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_role text := lower(btrim(coalesce(p_role, '')));
begin
  if v_actor_id is null then
    raise exception 'Sessão não autenticada.' using errcode = '42501';
  end if;

  v_actor_role := dc5_private.member_role(p_workspace_id);
  if v_actor_role is null or v_actor_role not in ('owner', 'admin') then
    raise exception 'Apenas proprietário ou administrador pode associar membros.'
      using errcode = '42501';
  end if;

  if length(v_email) < 6 or length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Informe um e-mail válido.' using errcode = '22023';
  end if;

  if v_role not in ('admin', 'editor', 'viewer') then
    raise exception 'Papel inválido. Não é permitido atribuir ou transferir o papel de proprietário por esta operação.'
      using errcode = '22023';
  end if;

  if v_actor_role = 'admin' and v_role not in ('editor', 'viewer') then
    raise exception 'Administradores podem atribuir apenas os papéis editor e viewer.'
      using errcode = '42501';
  end if;

  select u.id
    into v_target_user_id
    from auth.users u
   where lower(u.email) = v_email
     and u.deleted_at is null
     and u.email_confirmed_at is not null
   order by u.created_at desc
   limit 1;

  if v_target_user_id is null then
    raise exception 'Não encontramos uma conta ativa e com e-mail confirmado. Peça à pessoa que entre no Dataservice primeiro e tente novamente.'
      using errcode = 'P0002';
  end if;

  if v_target_user_id = v_actor_id then
    raise exception 'Sua conta já está autenticada nesta organização.'
      using errcode = '23505';
  end if;

  if exists (
    select 1
      from public.dc5_members m
     where m.workspace_id = p_workspace_id
       and m.user_id = v_target_user_id
  ) then
    raise exception 'Esta conta já consta na equipe. Use Editar para reativar ou alterar as permissões.'
      using errcode = '23505';
  end if;

  insert into public.dc5_members (workspace_id, user_id, role, active)
  values (p_workspace_id, v_target_user_id, v_role, true);

  return query
    select m.user_id, v_email, m.role, m.active, m.joined_at
      from public.dc5_members m
     where m.workspace_id = p_workspace_id
       and m.user_id = v_target_user_id;
end;
$function$;

create or replace function public.dc5_list_workspace_members(p_workspace_id uuid)
returns table (
  user_id uuid,
  email text,
  role text,
  active boolean,
  joined_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select * from dc5_private.list_workspace_members(p_workspace_id);
$function$;

create or replace function public.dc5_add_workspace_member_by_email(
  p_workspace_id uuid,
  p_email text,
  p_role text
)
returns table (
  user_id uuid,
  email text,
  role text,
  active boolean,
  joined_at timestamptz
)
language sql
security invoker
set search_path = ''
as $function$
  select * from dc5_private.add_workspace_member_by_email(p_workspace_id, p_email, p_role);
$function$;

revoke all on function dc5_private.list_workspace_members(uuid) from public, anon;
revoke all on function dc5_private.add_workspace_member_by_email(uuid, text, text) from public, anon;
grant execute on function dc5_private.list_workspace_members(uuid) to authenticated;
grant execute on function dc5_private.add_workspace_member_by_email(uuid, text, text) to authenticated;

revoke all on function public.dc5_list_workspace_members(uuid) from public, anon;
revoke all on function public.dc5_add_workspace_member_by_email(uuid, text, text) from public, anon;
grant execute on function public.dc5_list_workspace_members(uuid) to authenticated;
grant execute on function public.dc5_add_workspace_member_by_email(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';

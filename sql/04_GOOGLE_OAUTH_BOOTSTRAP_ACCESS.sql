-- Google OAuth bootstrap access control for Dataservice Condutor.
-- Run against project xacuawtdrdqjoyxmkykg after the Enterprise 6.0 schema.
-- The allowlist is intentionally private and starts empty. Add the first owner
-- email only after the project administrator confirms the exact Google account.

create table if not exists dc5_private.dc5_bootstrap_admin_emails (
  email text primary key,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint dc5_bootstrap_admin_email_normalized
    check (
      email = lower(btrim(email))
      and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    )
);

alter table dc5_private.dc5_bootstrap_admin_emails enable row level security;

revoke all on table dc5_private.dc5_bootstrap_admin_emails
  from public, anon, authenticated;
grant select, insert, update, delete on table dc5_private.dc5_bootstrap_admin_emails
  to service_role;

create or replace function dc5_private.is_bootstrap_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
     and exists (
       select 1
       from dc5_private.dc5_bootstrap_admin_emails a
       where a.active
         and lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
     );
$$;

revoke all on function dc5_private.is_bootstrap_admin() from public, anon;
grant execute on function dc5_private.is_bootstrap_admin() to authenticated;

drop policy if exists dc5_ws_create on public.dc5_workspaces;
create policy dc5_ws_create
on public.dc5_workspaces
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and (
    dc5_private.is_bootstrap_admin()
    or exists (
      select 1
      from public.dc5_members m
      where m.user_id = (select auth.uid())
        and m.active
        and m.role in ('owner', 'admin')
    )
  )
);

-- Verification:
-- select count(*) from dc5_private.dc5_bootstrap_admin_emails;
-- select policyname, with_check from pg_policies
--   where schemaname='public' and tablename='dc5_workspaces'
--     and policyname='dc5_ws_create';

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.daymark_sync_gate (
  singleton boolean primary key default true check (singleton),
  password_hash text not null,
  workspace jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.daymark_sync_gate enable row level security;
revoke all on public.daymark_sync_gate from anon, authenticated;

create or replace function public.daymark_read_workspace(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare saved_hash text; saved_workspace jsonb;
begin
  select password_hash, workspace into saved_hash, saved_workspace
    from public.daymark_sync_gate where singleton = true;
  if p_password is null or saved_hash is null or extensions.crypt(p_password, saved_hash) <> saved_hash then
    raise exception 'Invalid Daymark sync password' using errcode = '28000';
  end if;
  return saved_workspace;
end;
$$;

create or replace function public.daymark_write_workspace(p_password text, p_workspace jsonb)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare saved_hash text; changed_at timestamptz;
begin
  if p_workspace is null or jsonb_typeof(p_workspace) <> 'object' then
    raise exception 'Invalid workspace payload';
  end if;
  select password_hash into saved_hash from public.daymark_sync_gate where singleton = true for update;
  if p_password is null or saved_hash is null or extensions.crypt(p_password, saved_hash) <> saved_hash then
    raise exception 'Invalid Daymark sync password' using errcode = '28000';
  end if;
  update public.daymark_sync_gate set workspace = p_workspace, updated_at = now()
    where singleton = true returning updated_at into changed_at;
  return changed_at;
end;
$$;

revoke all on function public.daymark_read_workspace(text) from public;
revoke all on function public.daymark_write_workspace(text, jsonb) from public;
grant execute on function public.daymark_read_workspace(text) to anon, authenticated;
grant execute on function public.daymark_write_workspace(text, jsonb) to anon, authenticated;

-- Add a bcrypt password hash here before using sync. Keep the same strong
-- password private and enter it in Settings on each of your own devices.
-- select extensions.crypt('REPLACE_WITH_A_LONG_RANDOM_SYNC_PASSWORD', extensions.gen_salt('bf', 12));
-- insert into public.daymark_sync_gate(singleton, password_hash)
-- values (true, extensions.crypt('REPLACE_WITH_A_LONG_RANDOM_SYNC_PASSWORD', extensions.gen_salt('bf', 12)));

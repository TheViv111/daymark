-- Hardens Daymark sync with optimistic concurrency (revision), payload size/shape checks,
-- and v2 read/write RPCs while keeping v1 RPCs backward-compatible.

alter table public.daymark_sync_gate
  add column if not exists revision bigint not null default 1;

create or replace function public.daymark_read_workspace_v2(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_hash text;
  saved_workspace jsonb;
  saved_revision bigint;
  saved_updated_at timestamptz;
begin
  select password_hash, workspace, revision, updated_at
    into saved_hash, saved_workspace, saved_revision, saved_updated_at
    from public.daymark_sync_gate
   where singleton = true;

  if p_password is null or saved_hash is null or extensions.crypt(p_password, saved_hash) <> saved_hash then
    raise exception 'Invalid Daymark sync password' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'workspace', coalesce(saved_workspace, '{}'::jsonb),
    'revision', coalesce(saved_revision, 1),
    'updated_at', saved_updated_at
  );
end;
$$;

create or replace function public.daymark_write_workspace_v2(
  p_password text,
  p_workspace jsonb,
  p_expected_revision bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_hash text;
  current_revision bigint;
  next_revision bigint;
  changed_at timestamptz;
begin
  if p_workspace is null or jsonb_typeof(p_workspace) <> 'object' then
    raise exception 'Invalid workspace payload: expected JSON object';
  end if;

  if octet_length(p_workspace::text) > 5242880 then
    raise exception 'Workspace payload exceeds 5 MB limit';
  end if;

  if jsonb_typeof(p_workspace->'tasks') <> 'array' or jsonb_typeof(p_workspace->'lists') <> 'array' then
    raise exception 'Invalid workspace shape: tasks and lists must be arrays';
  end if;

  select password_hash, revision
    into saved_hash, current_revision
    from public.daymark_sync_gate
   where singleton = true
     for update;

  if p_password is null or saved_hash is null or extensions.crypt(p_password, saved_hash) <> saved_hash then
    raise exception 'Invalid Daymark sync password' using errcode = '28000';
  end if;

  if p_expected_revision is not null and p_expected_revision <> current_revision then
    raise exception 'SYNC_CONFLICT: expected revision %, found %', p_expected_revision, current_revision
      using errcode = '40001';
  end if;

  update public.daymark_sync_gate
     set workspace = p_workspace,
         revision = coalesce(revision, 1) + 1,
         updated_at = now()
   where singleton = true
  returning revision, updated_at into next_revision, changed_at;

  return jsonb_build_object(
    'revision', next_revision,
    'updated_at', changed_at
  );
end;
$$;

revoke all on function public.daymark_read_workspace_v2(text) from public;
revoke all on function public.daymark_write_workspace_v2(text, jsonb, bigint) from public;
grant execute on function public.daymark_read_workspace_v2(text) to anon, authenticated;
grant execute on function public.daymark_write_workspace_v2(text, jsonb, bigint) to anon, authenticated;

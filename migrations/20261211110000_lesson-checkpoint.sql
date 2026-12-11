alter table public.vanisign_families add column lesson_checkpoint jsonb;

create or replace function public.vanisign_account()
returns jsonb language sql stable security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select jsonb_build_object(
    'role', m.role,
    'profile', f.profile,
    'concepts', f.concepts,
    'signs', f.signs,
    'sessions', (select count(*) from public.vanisign_activities a where a.family_id = f.id),
    'checkpoint', f.lesson_checkpoint
  )
  from public.vanisign_members m
  join public.vanisign_families f on f.id = m.family_id
  where m.account_id = auth.uid()
$$;

create function public.vanisign_sync_lesson(
  p_checkpoint jsonb, p_profile jsonb default null, p_concepts jsonb default '{}',
  p_signs jsonb default '{}', p_activity uuid default null
)
returns void language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  saved_at bigint;
  resume_stage text := p_checkpoint->>'stage';
  resume_position integer;
begin
  if jsonb_typeof(p_checkpoint) is distinct from 'object'
    or not (p_checkpoint ?& array['stage','focus','position','retry','updatedAt'])
    or p_checkpoint - array['stage','focus','position','retry','updatedAt'] <> '{}'
    or coalesce(resume_stage, '') not in ('watch','learn','quiz','done')
    or (p_checkpoint->'focus' <> 'null'::jsonb and
      (jsonb_typeof(p_checkpoint->'focus') <> 'number' or p_checkpoint->>'focus' !~ '^[0-4]$'))
    or jsonb_typeof(p_checkpoint->'retry') is distinct from 'boolean'
    or jsonb_typeof(p_checkpoint->'position') is distinct from 'number'
    or p_checkpoint->>'position' !~ '^[0-9]{1,4}$'
    or jsonb_typeof(p_checkpoint->'updatedAt') is distinct from 'number'
    or p_checkpoint->>'updatedAt' !~ '^[0-9]{13}$' then
    raise exception 'Invalid lesson checkpoint.';
  end if;
  saved_at := (p_checkpoint->>'updatedAt')::bigint;
  resume_position := (p_checkpoint->>'position')::integer;
  if saved_at > extract(epoch from now() + interval '10 minutes') * 1000
    or resume_position > (case when resume_stage = 'watch' then 3600 else 4 end) then
    raise exception 'Invalid lesson checkpoint.';
  end if;

  perform public.vanisign_save(p_profile, p_concepts, p_signs, p_activity);
  update public.vanisign_families f
    set lesson_checkpoint = p_checkpoint
    from public.vanisign_members m
    where m.account_id = auth.uid() and m.family_id = f.id
      and saved_at > coalesce((f.lesson_checkpoint->>'updatedAt')::bigint, 0);
end;
$$;

revoke all on function public.vanisign_sync_lesson(jsonb, jsonb, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.vanisign_sync_lesson(jsonb, jsonb, jsonb, jsonb, uuid) to authenticated;

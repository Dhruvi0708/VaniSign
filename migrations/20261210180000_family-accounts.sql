-- VaniSign family data is only accessed through authenticated RPCs.
create table public.vanisign_families (
  id uuid primary key default gen_random_uuid(),
  profile jsonb not null default '{}',
  concepts jsonb not null default '{}',
  signs jsonb not null default '{}',
  invite_code uuid unique,
  invite_expires_at timestamptz
);

create table public.vanisign_members (
  account_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.vanisign_families(id) on delete cascade,
  role text not null check (role in ('parent', 'child')),
  unique (family_id, role)
);

create table public.vanisign_activities (
  family_id uuid not null references public.vanisign_families(id) on delete cascade,
  activity_id uuid not null,
  primary key (family_id, activity_id)
);

alter table public.vanisign_families enable row level security;
alter table public.vanisign_members enable row level security;
alter table public.vanisign_activities enable row level security;
revoke all on public.vanisign_families, public.vanisign_members, public.vanisign_activities from public, anon, authenticated;

create function public.vanisign_account()
returns jsonb language sql stable security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select jsonb_build_object(
    'role', m.role,
    'profile', f.profile,
    'concepts', f.concepts,
    'signs', f.signs,
    'sessions', (select count(*) from public.vanisign_activities a where a.family_id = f.id),
    'childLinked', exists (
      select 1 from public.vanisign_members c where c.family_id = f.id and c.role = 'child'
    )
  )
  from public.vanisign_members m
  join public.vanisign_families f on f.id = m.family_id
  where m.account_id = auth.uid()
$$;

create function public.vanisign_enroll(p_role text, p_code uuid default null)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  viewer uuid := auth.uid();
  target_family uuid;
begin
  if viewer is null then raise exception 'Sign in first.'; end if;
  -- Serialize initial enrollment for this verified account, including double submits.
  perform pg_advisory_xact_lock(hashtextextended(viewer::text, 0));
  if exists (select 1 from public.vanisign_members where account_id = viewer) then
    raise exception 'This account already belongs to a family.';
  end if;
  if p_role = 'parent' then
    insert into public.vanisign_families default values returning id into target_family;
  elsif p_role = 'child' then
    update public.vanisign_families
      set invite_code = null, invite_expires_at = null
      where invite_code = p_code and invite_expires_at > now()
      returning id into target_family;
    if target_family is null then raise exception 'The family code is invalid or has expired.'; end if;
  else
    raise exception 'Choose parent or child.';
  end if;
  insert into public.vanisign_members (account_id, family_id, role)
    values (viewer, target_family, p_role);
  return public.vanisign_account();
end;
$$;

create function public.vanisign_child_invite()
returns uuid language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  target_family uuid;
  new_code uuid;
begin
  select family_id into target_family from public.vanisign_members
    where account_id = auth.uid() and role = 'parent';
  if target_family is null then raise exception 'Only the parent can invite a learner.'; end if;
  perform 1 from public.vanisign_families where id = target_family for update;
  if not exists (select 1 from public.vanisign_families where id = target_family and profile <> '{}') then
    raise exception 'Save the family profile before inviting a learner.';
  end if;
  if exists (select 1 from public.vanisign_members where family_id = target_family and role = 'child') then
    raise exception 'A learner account is already linked.';
  end if;
  update public.vanisign_families
    set invite_code = gen_random_uuid(), invite_expires_at = now() + interval '24 hours'
    where id = target_family returning invite_code into new_code;
  return new_code;
end;
$$;

create function public.vanisign_save(
  p_profile jsonb default null, p_concepts jsonb default '{}',
  p_signs jsonb default '{}', p_activity uuid default null
)
returns void language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  member public.vanisign_members%rowtype;
  entry record;
begin
  select * into member from public.vanisign_members where account_id = auth.uid();
  if not found then raise exception 'A linked family account is required.'; end if;
  if p_profile is not null then
    if member.role <> 'parent' then raise exception 'Only the parent can edit the profile.'; end if;
    if jsonb_typeof(p_profile) <> 'object'
      or p_profile - array['learner','parent','grade','board','learnerLevel','parentLevel','language'] <> '{}'
      or not (p_profile ?& array['learner','parent','grade','board','learnerLevel','parentLevel','language'])
      or exists (select 1 from jsonb_each(p_profile) as e where jsonb_typeof(e.value) <> 'string')
      or length(btrim(p_profile->>'learner')) not between 1 and 40
      or length(btrim(p_profile->>'parent')) not between 1 and 40
      or p_profile->>'grade' !~ '^[1-8]$'
      or p_profile->>'board' not in ('NCERT / CBSE','State board','Other')
      or p_profile->>'learnerLevel' not in ('Just starting','Basic signs','Comfortable')
      or p_profile->>'parentLevel' not in ('Just starting','Basic signs','Comfortable')
      or p_profile->>'language' not in ('en','hi') then
      raise exception 'The family profile is incomplete or invalid.';
    end if;
    update public.vanisign_families set profile = p_profile where id = member.family_id;
  end if;

  if jsonb_typeof(p_concepts) is distinct from 'object' or jsonb_typeof(p_signs) is distinct from 'object' then
    raise exception 'Invalid progress.';
  end if;
  if member.role = 'child' and p_signs <> '{}' then
    raise exception 'Only the parent can change the sign checklist.';
  end if;
  for entry in select * from jsonb_each_text(p_concepts) loop
    if entry.key not in ('mouth','pipe','stomach','small','large')
      or entry.value is null or entry.value not in ('learning','understood','needs practice') then
      raise exception 'Invalid concept progress.';
    end if;
    update public.vanisign_families
      set concepts = jsonb_set(concepts, array[entry.key], to_jsonb(entry.value))
      where id = member.family_id and (entry.value <> 'learning' or not concepts ? entry.key);
  end loop;

  if p_signs <> '{}' then
    for entry in select * from jsonb_each(p_signs) loop
      if length(entry.key) not between 1 and 40 or jsonb_typeof(entry.value) <> 'boolean' then
        raise exception 'Invalid sign progress.';
      end if;
    end loop;
    update public.vanisign_families set signs = signs || p_signs where id = member.family_id;
  end if;

  if p_activity is not null then
    insert into public.vanisign_activities (family_id, activity_id)
      values (member.family_id, p_activity) on conflict do nothing;
  end if;
end;
$$;

revoke all on function public.vanisign_account() from public, anon;
revoke all on function public.vanisign_enroll(text, uuid) from public, anon;
revoke all on function public.vanisign_child_invite() from public, anon;
revoke all on function public.vanisign_save(jsonb, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.vanisign_account() to authenticated;
grant execute on function public.vanisign_enroll(text, uuid) to authenticated;
grant execute on function public.vanisign_child_invite() to authenticated;
grant execute on function public.vanisign_save(jsonb, jsonb, jsonb, uuid) to authenticated;

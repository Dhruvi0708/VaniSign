-- Keep existing accounts and progress while restricting new enrollment to family accounts.
create or replace function public.vanisign_enroll(p_role text, p_code uuid default null)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  viewer uuid := auth.uid();
  target_family uuid;
begin
  if viewer is null then raise exception 'Sign in first.'; end if;
  if p_role is distinct from 'parent' or p_code is not null then
    raise exception 'Create a family account and choose a dashboard when signing in.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(viewer::text, 0));
  if exists (select 1 from public.vanisign_members where account_id = viewer) then
    raise exception 'This account already belongs to a family.';
  end if;
  insert into public.vanisign_families default values returning id into target_family;
  insert into public.vanisign_members (account_id, family_id, role)
    values (viewer, target_family, 'parent');
  return public.vanisign_account();
end;
$$;

revoke execute on function public.vanisign_child_invite() from public, anon, authenticated;

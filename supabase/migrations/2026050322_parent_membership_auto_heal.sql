create or replace function public.ensure_parent_membership_for_user(p_user_id uuid)
returns table(school_id uuid, role_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_id uuid;
begin
  select r.id
  into v_role_id
  from public.roles r
  where r.code = 'parent'
  limit 1;

  if v_role_id is null then
    return;
  end if;

  insert into public.user_roles (school_id, user_id, role_id)
  select p.school_id, p.user_id, v_role_id
  from public.parents p
  where p.user_id = p_user_id
  on conflict (school_id, user_id, role_id) do nothing;

  return query
  select ur.school_id, ur.role_id
  from public.user_roles ur
  where ur.user_id = p_user_id
    and ur.role_id = v_role_id;
end;
$$;

revoke all on function public.ensure_parent_membership_for_user(uuid) from public;
grant execute on function public.ensure_parent_membership_for_user(uuid) to authenticated;

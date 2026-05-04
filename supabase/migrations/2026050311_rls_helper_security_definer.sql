create or replace function public.is_school_member(target_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.school_id = target_school_id
      and ur.user_id = auth.uid()
  );
$$;

create or replace function public.has_role(target_school_id uuid, target_role_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.school_id = target_school_id
      and ur.user_id = auth.uid()
      and r.code = target_role_code
  );
$$;

revoke all on function public.is_school_member(uuid) from public;
revoke all on function public.has_role(uuid, text) from public;

grant execute on function public.is_school_member(uuid) to authenticated;
grant execute on function public.has_role(uuid, text) to authenticated;

create or replace function public.accept_parent_invite(
  p_invite_token text,
  p_actor_user_id uuid
)
returns table(parent_id uuid, school_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.parent_invites%rowtype;
  v_parent_role_id uuid;
begin
  select pi.*
  into v_invite
  from public.parent_invites pi
  where pi.invite_token = p_invite_token
    and pi.status = 'pending'
    and pi.expires_at > now()
  order by pi.created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'INVITE_INVALID_OR_EXPIRED';
  end if;

  update public.parents p
  set user_id = p_actor_user_id,
      updated_at = now()
  where p.id = v_invite.parent_id
    and p.school_id = v_invite.school_id;

  select r.id
  into v_parent_role_id
  from public.roles r
  where r.code = 'parent'
  limit 1;

  if v_parent_role_id is not null then
    insert into public.user_roles (school_id, user_id, role_id)
    values (v_invite.school_id, p_actor_user_id, v_parent_role_id)
    on conflict (school_id, user_id, role_id) do nothing;
  end if;

  update public.parent_invites pi
  set status = 'accepted',
      used_at = now(),
      updated_at = now()
  where pi.id = v_invite.id;

  return query
  select v_invite.parent_id, v_invite.school_id;
end;
$$;

revoke all on function public.accept_parent_invite(text, uuid) from public;
grant execute on function public.accept_parent_invite(text, uuid) to authenticated;

do $$
declare
  v_parent_role_id uuid;
begin
  select r.id
  into v_parent_role_id
  from public.roles r
  where r.code = 'parent'
  limit 1;

  if v_parent_role_id is null then
    insert into public.roles (code, name, description)
    values ('parent', 'Parent', 'Parent portal role')
    on conflict (code) do nothing;

    select r.id
    into v_parent_role_id
    from public.roles r
    where r.code = 'parent'
    limit 1;
  end if;

  if v_parent_role_id is not null then
    insert into public.user_roles (school_id, user_id, role_id)
    select p.school_id, p.user_id, v_parent_role_id
    from public.parents p
    where p.user_id is not null
    on conflict (school_id, user_id, role_id) do nothing;
  end if;
end $$;

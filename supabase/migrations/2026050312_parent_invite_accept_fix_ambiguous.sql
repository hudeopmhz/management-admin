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

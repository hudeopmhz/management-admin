grant usage on schema public to anon, authenticated;

grant select on table public.schools to authenticated;
grant select, insert, update on table public.user_profiles to authenticated;
grant select on table public.roles to authenticated;
grant select on table public.permissions to authenticated;
grant select on table public.role_permissions to authenticated;
grant select, insert, update, delete on table public.user_roles to authenticated;
grant select, insert on table public.audit_log to authenticated;

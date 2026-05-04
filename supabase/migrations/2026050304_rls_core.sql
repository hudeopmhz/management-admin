create or replace function public.is_school_member(target_school_id uuid)
returns boolean
language sql
stable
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

alter table public.schools enable row level security;
alter table public.user_profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.audit_log enable row level security;

create policy schools_select_member
on public.schools
for select
using (public.is_school_member(id));

create policy schools_update_admin
on public.schools
for update
using (public.has_role(id, 'school_admin') or public.has_role(id, 'super_admin'));

create policy user_profiles_self_select
on public.user_profiles
for select
using (id = auth.uid());

create policy user_profiles_self_insert
on public.user_profiles
for insert
with check (id = auth.uid());

create policy user_profiles_self_update
on public.user_profiles
for update
using (id = auth.uid());

create policy roles_read_authenticated
on public.roles
for select
using (auth.uid() is not null);

create policy permissions_read_authenticated
on public.permissions
for select
using (auth.uid() is not null);

create policy role_permissions_read_authenticated
on public.role_permissions
for select
using (auth.uid() is not null);

create policy user_roles_select_scoped
on public.user_roles
for select
using (
  user_id = auth.uid()
  or public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
);

create policy user_roles_manage_admin
on public.user_roles
for all
using (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'))
with check (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'));

create policy audit_log_select_admin
on public.audit_log
for select
using (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'));

create policy audit_log_insert_member
on public.audit_log
for insert
with check (public.is_school_member(school_id));

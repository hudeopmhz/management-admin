do $$
declare
  v_school_id uuid := '11111111-1111-1111-1111-111111111111';
  v_admin_role_id uuid;
  v_admin_user_id uuid;
  v_admin_user_text text;
begin
  insert into public.schools (id, name, code)
  values (v_school_id, 'Dev School', 'DEV-SCHOOL')
  on conflict (id) do update set
    name = excluded.name,
    code = excluded.code,
    updated_at = now();

  insert into public.roles (code, name, description)
  values
    ('super_admin', 'Super Admin', 'Platform-level admin role'),
    ('school_admin', 'School Admin', 'Tenant administrator role'),
    ('registrar', 'Registrar', 'Admissions role'),
    ('teacher', 'Teacher', 'Teacher role'),
    ('accountant', 'Accountant', 'Billing role'),
    ('content_manager', 'Content Manager', 'Content publishing role'),
    ('parent', 'Parent', 'Parent portal role'),
    ('student', 'Student', 'Student portal role')
  on conflict (code) do update set
    name = excluded.name,
    description = excluded.description,
    updated_at = now();

  insert into public.permissions (code, name, description)
  values
    ('portal.access', 'Portal Access', 'Access to portal shell'),
    ('dashboard.read', 'Read Dashboard', 'Read dashboard data'),
    ('users.manage', 'Manage Users', 'Manage school users'),
    ('classes.read', 'Read Classes', 'Read teacher classes'),
    ('children.read', 'Read Children', 'Read parent children records')
  on conflict (code) do update set
    name = excluded.name,
    description = excluded.description,
    updated_at = now();

  insert into public.role_permissions (role_id, permission_id)
  select r.id, p.id
  from public.roles r
  join public.permissions p on p.code in ('portal.access', 'dashboard.read', 'users.manage')
  where r.code in ('super_admin', 'school_admin')
  on conflict (role_id, permission_id) do nothing;

  insert into public.role_permissions (role_id, permission_id)
  select r.id, p.id
  from public.roles r
  join public.permissions p on p.code in ('portal.access', 'dashboard.read', 'classes.read')
  where r.code = 'teacher'
  on conflict (role_id, permission_id) do nothing;

  insert into public.role_permissions (role_id, permission_id)
  select r.id, p.id
  from public.roles r
  join public.permissions p on p.code in ('portal.access', 'dashboard.read', 'children.read')
  where r.code = 'parent'
  on conflict (role_id, permission_id) do nothing;

  select id into v_admin_role_id
  from public.roles
  where code = 'school_admin';

  v_admin_user_text := nullif(current_setting('app.dev_admin_user_id', true), '');

  if v_admin_user_text is not null then
    v_admin_user_id := v_admin_user_text::uuid;
  else
    select id
    into v_admin_user_id
    from auth.users
    order by created_at asc
    limit 1;
  end if;

  if v_admin_user_id is not null and v_admin_role_id is not null then
    insert into public.user_profiles (id, full_name)
    values (v_admin_user_id, 'Dev School Admin')
    on conflict (id) do update set
      full_name = excluded.full_name,
      updated_at = now();

    insert into public.user_roles (school_id, user_id, role_id)
    values (v_school_id, v_admin_user_id, v_admin_role_id)
    on conflict (school_id, user_id, role_id) do nothing;
  end if;
end $$;

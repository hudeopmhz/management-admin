alter table public.enquiries enable row level security;
alter table public.applications enable row level security;

create policy enquiries_insert_public
on public.enquiries
for insert
with check (
  exists (
    select 1
    from public.schools s
    where s.id = school_id
  )
);

create policy enquiries_select_admissions
on public.enquiries
for select
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
);

create policy enquiries_update_admissions
on public.enquiries
for update
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
);

create policy applications_select_admissions
on public.applications
for select
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
);

create policy applications_insert_admissions
on public.applications
for insert
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
);

create policy applications_update_admissions
on public.applications
for update
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'registrar')
);

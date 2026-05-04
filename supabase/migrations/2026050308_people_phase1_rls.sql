alter table public.staff enable row level security;
alter table public.parents enable row level security;
alter table public.parent_invites enable row level security;

create policy staff_select_school_member
on public.staff
for select
using (public.is_school_member(school_id));

create policy staff_manage_school_admin
on public.staff
for all
using (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'))
with check (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'));

create policy parents_select_school_member
on public.parents
for select
using (public.is_school_member(school_id));

create policy parents_manage_school_admin
on public.parents
for all
using (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'))
with check (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'));

create policy parent_invites_select_school_admin
on public.parent_invites
for select
using (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'));

create policy parent_invites_manage_school_admin
on public.parent_invites
for all
using (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'))
with check (public.has_role(school_id, 'school_admin') or public.has_role(school_id, 'super_admin'));

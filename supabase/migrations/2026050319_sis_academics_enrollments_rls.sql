alter table public.students enable row level security;
alter table public.student_guardians enable row level security;
alter table public.academic_years enable row level security;
alter table public.classes enable row level security;
alter table public.class_teachers enable row level security;
alter table public.enrollments enable row level security;

create policy students_select_member_or_linked_parent
on public.students
for select
using (
  public.is_school_member(school_id)
  or exists (
    select 1
    from public.student_guardians sg
    join public.parents p on p.id = sg.parent_id
    where sg.student_id = students.id
      and p.user_id = auth.uid()
  )
);

create policy students_manage_sis
on public.students
for all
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

create policy student_guardians_select_member
on public.student_guardians
for select
using (public.is_school_member(school_id));

create policy student_guardians_manage_sis
on public.student_guardians
for all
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

create policy academic_years_select_member
on public.academic_years
for select
using (public.is_school_member(school_id));

create policy academic_years_manage_sis
on public.academic_years
for all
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

create policy classes_select_member
on public.classes
for select
using (public.is_school_member(school_id));

create policy classes_manage_sis
on public.classes
for all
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

create policy class_teachers_select_member
on public.class_teachers
for select
using (public.is_school_member(school_id));

create policy class_teachers_manage_sis
on public.class_teachers
for all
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

create policy enrollments_select_member_or_linked_parent
on public.enrollments
for select
using (
  public.is_school_member(school_id)
  or exists (
    select 1
    from public.student_guardians sg
    join public.parents p on p.id = sg.parent_id
    where sg.student_id = enrollments.student_id
      and p.user_id = auth.uid()
  )
);

create policy enrollments_manage_sis
on public.enrollments
for all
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

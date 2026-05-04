drop policy if exists enquiries_insert_public on public.enquiries;
drop policy if exists enquiries_insert_anon on public.enquiries;
drop policy if exists enquiries_insert_authenticated on public.enquiries;

create policy enquiries_insert_anon
on public.enquiries
for insert
to anon
with check (
  school_id is not null
  and length(trim(full_name)) > 0
  and length(trim(email)) > 0
);

create policy enquiries_insert_authenticated
on public.enquiries
for insert
to authenticated
with check (
  school_id is not null
  and length(trim(full_name)) > 0
  and length(trim(email)) > 0
);

grant usage on schema public to anon, authenticated;
grant insert on table public.enquiries to anon;
grant select, insert, update on table public.enquiries to authenticated;

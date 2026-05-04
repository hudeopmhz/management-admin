drop policy if exists enquiries_insert_public on public.enquiries;

create policy enquiries_insert_public
on public.enquiries
for insert
with check (school_id is not null);

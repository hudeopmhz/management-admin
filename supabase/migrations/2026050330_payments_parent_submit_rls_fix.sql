drop policy if exists payments_insert_parent_submit on public.payments;
create policy payments_insert_parent_submit
on public.payments
for insert
to authenticated
with check (
  exists (
    select 1
    from public.invoices i
    where i.id = payments.invoice_id
      and i.school_id = payments.school_id
      and (
        exists (
          select 1
          from public.parents p
          where p.id = i.parent_id
            and p.user_id = auth.uid()
        )
        or exists (
          select 1
          from public.student_guardians sg
          join public.parents p2 on p2.id = sg.parent_id
          where sg.student_id = i.student_id
            and p2.user_id = auth.uid()
        )
      )
  )
);

alter table public.fee_plans enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.receipts enable row level security;

drop policy if exists fee_plans_select_member on public.fee_plans;
create policy fee_plans_select_member
on public.fee_plans
for select
using (public.is_school_member(school_id));

drop policy if exists fee_plans_manage_billing on public.fee_plans;
create policy fee_plans_manage_billing
on public.fee_plans
for all
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
);

drop policy if exists invoices_select_member_or_parent on public.invoices;
create policy invoices_select_member_or_parent
on public.invoices
for select
using (
  public.is_school_member(school_id)
  or (parent_id is not null and exists (
    select 1
    from public.parents p
    where p.id = invoices.parent_id
      and p.user_id = auth.uid()
  ))
  or (student_id is not null and exists (
    select 1
    from public.student_guardians sg
    join public.parents p on p.id = sg.parent_id
    where sg.student_id = invoices.student_id
      and p.user_id = auth.uid()
  ))
);

drop policy if exists invoices_manage_billing on public.invoices;
create policy invoices_manage_billing
on public.invoices
for all
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
);

drop policy if exists invoice_items_select_member_or_parent on public.invoice_items;
create policy invoice_items_select_member_or_parent
on public.invoice_items
for select
using (
  public.is_school_member(school_id)
  or exists (
    select 1
    from public.invoices i
    left join public.parents p on p.id = i.parent_id
    left join public.student_guardians sg on sg.student_id = i.student_id
    left join public.parents p2 on p2.id = sg.parent_id
    where i.id = invoice_items.invoice_id
      and (
        p.user_id = auth.uid()
        or p2.user_id = auth.uid()
      )
  )
);

drop policy if exists invoice_items_manage_billing on public.invoice_items;
create policy invoice_items_manage_billing
on public.invoice_items
for all
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
);

drop policy if exists payments_select_member_or_parent on public.payments;
create policy payments_select_member_or_parent
on public.payments
for select
using (
  public.is_school_member(school_id)
  or exists (
    select 1
    from public.invoices i
    left join public.parents p on p.id = i.parent_id
    left join public.student_guardians sg on sg.student_id = i.student_id
    left join public.parents p2 on p2.id = sg.parent_id
    where i.id = payments.invoice_id
      and (
        p.user_id = auth.uid()
        or p2.user_id = auth.uid()
      )
  )
);

drop policy if exists payments_manage_billing on public.payments;
create policy payments_manage_billing
on public.payments
for all
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
);

drop policy if exists receipts_select_member_or_parent on public.receipts;
create policy receipts_select_member_or_parent
on public.receipts
for select
using (
  public.is_school_member(school_id)
  or exists (
    select 1
    from public.payments pay
    join public.invoices i on i.id = pay.invoice_id
    left join public.parents p on p.id = i.parent_id
    left join public.student_guardians sg on sg.student_id = i.student_id
    left join public.parents p2 on p2.id = sg.parent_id
    where pay.id = receipts.payment_id
      and (
        p.user_id = auth.uid()
        or p2.user_id = auth.uid()
      )
  )
);

drop policy if exists receipts_manage_billing on public.receipts;
create policy receipts_manage_billing
on public.receipts
for all
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
)
with check (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
);

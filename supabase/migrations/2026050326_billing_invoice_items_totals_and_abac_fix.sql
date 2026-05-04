create or replace function public.set_invoice_item_line_total()
returns trigger
language plpgsql
as $$
begin
  new.quantity := coalesce(new.quantity, 0);
  new.unit_price := coalesce(new.unit_price, 0);
  new.line_total := round((new.quantity * new.unit_price)::numeric, 2);
  return new;
end;
$$;

create or replace function public.recalculate_invoice_totals(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subtotal numeric(12, 2);
begin
  select coalesce(sum(ii.line_total), 0)::numeric(12, 2)
  into v_subtotal
  from public.invoice_items ii
  where ii.invoice_id = p_invoice_id;

  update public.invoices i
  set subtotal = v_subtotal,
      total = v_subtotal,
      updated_at = now()
  where i.id = p_invoice_id;
end;
$$;

create or replace function public.invoice_items_recalculate_invoice_trigger()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalculate_invoice_totals(old.invoice_id);
    return old;
  end if;

  perform public.recalculate_invoice_totals(new.invoice_id);

  if tg_op = 'UPDATE' and old.invoice_id is distinct from new.invoice_id then
    perform public.recalculate_invoice_totals(old.invoice_id);
  end if;

  return new;
end;
$$;

drop trigger if exists invoice_items_set_line_total on public.invoice_items;
create trigger invoice_items_set_line_total
before insert or update on public.invoice_items
for each row execute function public.set_invoice_item_line_total();

drop trigger if exists invoice_items_recalculate_invoice on public.invoice_items;
create trigger invoice_items_recalculate_invoice
after insert or update or delete on public.invoice_items
for each row execute function public.invoice_items_recalculate_invoice_trigger();

revoke all on function public.recalculate_invoice_totals(uuid) from public;
grant execute on function public.recalculate_invoice_totals(uuid) to authenticated;

drop policy if exists invoices_select_member_or_parent on public.invoices;
drop policy if exists invoices_select_billing_or_parent on public.invoices;
create policy invoices_select_billing_or_parent
on public.invoices
for select
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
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

drop policy if exists invoice_items_select_member_or_parent on public.invoice_items;
drop policy if exists invoice_items_select_billing_or_parent on public.invoice_items;
create policy invoice_items_select_billing_or_parent
on public.invoice_items
for select
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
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

drop policy if exists payments_select_member_or_parent on public.payments;
drop policy if exists payments_select_billing_or_parent on public.payments;
create policy payments_select_billing_or_parent
on public.payments
for select
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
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

drop policy if exists receipts_select_member_or_parent on public.receipts;
drop policy if exists receipts_select_billing_or_parent on public.receipts;
create policy receipts_select_billing_or_parent
on public.receipts
for select
using (
  public.has_role(school_id, 'school_admin')
  or public.has_role(school_id, 'super_admin')
  or public.has_role(school_id, 'accountant')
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

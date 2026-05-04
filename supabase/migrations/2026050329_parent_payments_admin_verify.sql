create or replace function public.recalculate_invoice_totals(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subtotal numeric(12, 2);
  v_amount_paid numeric(12, 2);
  v_balance_due numeric(12, 2);
  v_status text;
begin
  select coalesce(sum(ii.line_total), 0)::numeric(12, 2)
  into v_subtotal
  from public.invoice_items ii
  where ii.invoice_id = p_invoice_id;

  select coalesce(sum(pay.amount), 0)::numeric(12, 2)
  into v_amount_paid
  from public.payments pay
  where pay.invoice_id = p_invoice_id
    and pay.status = 'confirmed';

  v_balance_due := greatest(v_subtotal - v_amount_paid, 0)::numeric(12, 2);

  if v_amount_paid <= 0 then
    v_status := 'issued';
  elsif v_balance_due > 0 then
    v_status := 'partial';
  else
    v_status := 'paid';
  end if;

  update public.invoices i
  set subtotal = v_subtotal,
      total = v_subtotal,
      amount_paid = v_amount_paid,
      balance_due = v_balance_due,
      status = v_status,
      updated_at = now()
  where i.id = p_invoice_id;
end;
$$;

update public.payments
set status = 'confirmed',
    updated_at = now()
where status = 'recorded';

with target as (
  select i.id
  from public.invoices i
)
select public.recalculate_invoice_totals(target.id)
from target;

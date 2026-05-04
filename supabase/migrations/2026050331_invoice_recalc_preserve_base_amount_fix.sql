create or replace function public.recalculate_invoice_totals(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_items_subtotal numeric(12, 2);
  v_items_count int;
  v_amount_paid numeric(12, 2);
  v_balance_due numeric(12, 2);
  v_status text;
  v_base_subtotal numeric(12, 2);
  v_existing_subtotal numeric(12, 2);
  v_existing_total numeric(12, 2);
  v_fee_plan_amount numeric(12, 2);
begin
  select i.subtotal, i.total, fp.amount
  into v_existing_subtotal, v_existing_total, v_fee_plan_amount
  from public.invoices i
  left join public.fee_plans fp on fp.id = i.fee_plan_id
  where i.id = p_invoice_id;

  select coalesce(sum(ii.line_total), 0)::numeric(12, 2), count(*)::int
  into v_items_subtotal, v_items_count
  from public.invoice_items ii
  where ii.invoice_id = p_invoice_id;

  if v_items_count > 0 then
    v_base_subtotal := v_items_subtotal;
  else
    v_base_subtotal := coalesce(v_fee_plan_amount, v_existing_subtotal, v_existing_total, 0)::numeric(12, 2);
  end if;

  select coalesce(sum(pay.amount), 0)::numeric(12, 2)
  into v_amount_paid
  from public.payments pay
  where pay.invoice_id = p_invoice_id
    and pay.status = 'confirmed';

  v_balance_due := greatest(v_base_subtotal - v_amount_paid, 0)::numeric(12, 2);

  if v_amount_paid <= 0 then
    v_status := 'issued';
  elsif v_balance_due > 0 then
    v_status := 'partial';
  else
    v_status := 'paid';
  end if;

  update public.invoices i
  set subtotal = v_base_subtotal,
      total = v_base_subtotal,
      amount_paid = v_amount_paid,
      balance_due = v_balance_due,
      status = v_status,
      updated_at = now()
  where i.id = p_invoice_id;
end;
$$;

with target as (
  select i.id
  from public.invoices i
)
select public.recalculate_invoice_totals(target.id)
from target;

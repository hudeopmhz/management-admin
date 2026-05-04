alter table public.invoices
  add column if not exists amount_paid numeric(12, 2) not null default 0,
  add column if not exists balance_due numeric(12, 2) not null default 0;

create unique index if not exists uq_receipts_payment_id on public.receipts(payment_id);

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
    and pay.status in ('recorded', 'confirmed');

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

create or replace function public.payments_recalculate_invoice_trigger()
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

drop trigger if exists payments_recalculate_invoice on public.payments;
create trigger payments_recalculate_invoice
after insert or update or delete on public.payments
for each row execute function public.payments_recalculate_invoice_trigger();

with target as (
  select i.id
  from public.invoices i
)
select public.recalculate_invoice_totals(target.id)
from target;

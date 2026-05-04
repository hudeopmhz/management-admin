alter table public.student_fee_structures enable row level security;

drop policy if exists student_fee_structures_select_member on public.student_fee_structures;
create policy student_fee_structures_select_member
on public.student_fee_structures
for select
using (public.is_school_member(school_id));

drop policy if exists student_fee_structures_manage_billing on public.student_fee_structures;
create policy student_fee_structures_manage_billing
on public.student_fee_structures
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

grant select, insert, update, delete on table public.student_fee_structures to authenticated;

create or replace function public.generate_monthly_invoices_for_school(
  p_school_id uuid,
  p_target_month date default current_date
)
returns table(created_count int, skipped_count int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month_start date := date_trunc('month', p_target_month)::date;
  v_month_label text := to_char(v_month_start, 'YYYY-MM');
  v_created int := 0;
  v_skipped int := 0;
  v_parent_id uuid;
  v_invoice_id uuid;
  r record;
begin
  for r in
    select sfs.id, sfs.student_id, sfs.fee_plan_id, sfs.billing_day, fp.name as fee_plan_name, fp.amount, fp.currency
    from public.student_fee_structures sfs
    join public.fee_plans fp on fp.id = sfs.fee_plan_id
    where sfs.school_id = p_school_id
      and sfs.auto_generate = true
      and fp.billing_cycle = 'monthly'
      and sfs.start_date <= (v_month_start + interval '1 month - 1 day')::date
      and (sfs.end_date is null or sfs.end_date >= v_month_start)
  loop
    if exists (
      select 1
      from public.invoices i
      where i.school_id = p_school_id
        and i.student_id = r.student_id
        and i.fee_plan_id = r.fee_plan_id
        and i.generation_source = 'auto_monthly'
        and i.period_month = v_month_start
    ) then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    select sg.parent_id
    into v_parent_id
    from public.student_guardians sg
    where sg.school_id = p_school_id
      and sg.student_id = r.student_id
    order by sg.is_primary desc, sg.created_at asc
    limit 1;

    insert into public.invoices (
      school_id,
      fee_plan_id,
      parent_id,
      student_id,
      invoice_number,
      issue_date,
      due_date,
      status,
      subtotal,
      total,
      amount_paid,
      balance_due,
      notes,
      generation_source,
      period_month
    )
    values (
      p_school_id,
      r.fee_plan_id,
      v_parent_id,
      r.student_id,
      'INV-AUTO-' || to_char(v_month_start, 'YYYYMM') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
      v_month_start,
      (v_month_start + ((greatest(1, least(28, r.billing_day)) - 1) * interval '1 day'))::date,
      'issued',
      coalesce(r.amount, 0),
      coalesce(r.amount, 0),
      0,
      coalesce(r.amount, 0),
      'Auto-generated monthly invoice for ' || v_month_label,
      'auto_monthly',
      v_month_start
    )
    returning id into v_invoice_id;

    insert into public.invoice_items (
      school_id,
      invoice_id,
      description,
      quantity,
      unit_price,
      line_total
    )
    values (
      p_school_id,
      v_invoice_id,
      'Monthly fee - ' || coalesce(r.fee_plan_name, 'Plan') || ' (' || v_month_label || ')',
      1,
      coalesce(r.amount, 0),
      coalesce(r.amount, 0)
    );

    v_created := v_created + 1;
  end loop;

  return query select v_created, v_skipped;
end;
$$;

revoke all on function public.generate_monthly_invoices_for_school(uuid, date) from public;
grant execute on function public.generate_monthly_invoices_for_school(uuid, date) to authenticated;

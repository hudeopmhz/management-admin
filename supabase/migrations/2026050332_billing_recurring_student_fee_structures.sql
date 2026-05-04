create table if not exists public.student_fee_structures (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  fee_plan_id uuid not null references public.fee_plans(id) on delete cascade,
  start_date date not null default current_date,
  end_date date,
  billing_day int not null default 1,
  auto_generate boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, student_id, fee_plan_id, start_date)
);

alter table public.invoices
  add column if not exists generation_source text not null default 'manual',
  add column if not exists period_month date;

create index if not exists idx_student_fee_structures_school on public.student_fee_structures(school_id);
create index if not exists idx_student_fee_structures_student on public.student_fee_structures(student_id);
create index if not exists idx_invoices_period_month on public.invoices(period_month);

create unique index if not exists uq_invoices_auto_monthly_period
on public.invoices(school_id, student_id, fee_plan_id, period_month)
where generation_source = 'auto_monthly' and period_month is not null;

drop trigger if exists student_fee_structures_set_updated_at on public.student_fee_structures;
create trigger student_fee_structures_set_updated_at
before update on public.student_fee_structures
for each row execute function public.set_updated_at();

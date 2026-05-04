create table if not exists public.fee_plans (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  billing_cycle text not null,
  amount numeric(12, 2) not null,
  currency text not null default 'USD',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, name)
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  fee_plan_id uuid references public.fee_plans(id) on delete set null,
  parent_id uuid references public.parents(id) on delete set null,
  student_id uuid references public.students(id) on delete set null,
  invoice_number text not null,
  issue_date date not null default current_date,
  due_date date,
  status text not null default 'issued',
  subtotal numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  notes text,
  pdf_file_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, invoice_number)
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric(10, 2) not null default 1,
  unit_price numeric(12, 2) not null default 0,
  line_total numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  amount numeric(12, 2) not null,
  payment_method text not null,
  payment_date date not null default current_date,
  status text not null default 'recorded',
  reference text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  payment_id uuid not null references public.payments(id) on delete cascade,
  receipt_number text not null,
  issued_at timestamptz not null default now(),
  pdf_file_path text,
  created_at timestamptz not null default now(),
  unique (school_id, receipt_number)
);

create index if not exists idx_fee_plans_school on public.fee_plans(school_id);
create index if not exists idx_invoices_school on public.invoices(school_id);
create index if not exists idx_invoices_parent on public.invoices(parent_id);
create index if not exists idx_invoices_student on public.invoices(student_id);
create index if not exists idx_invoice_items_school on public.invoice_items(school_id);
create index if not exists idx_payments_school on public.payments(school_id);
create index if not exists idx_payments_invoice on public.payments(invoice_id);
create index if not exists idx_receipts_school on public.receipts(school_id);

drop trigger if exists fee_plans_set_updated_at on public.fee_plans;
create trigger fee_plans_set_updated_at
before update on public.fee_plans
for each row execute function public.set_updated_at();

drop trigger if exists invoices_set_updated_at on public.invoices;
create trigger invoices_set_updated_at
before update on public.invoices
for each row execute function public.set_updated_at();

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  message text,
  status text not null default 'new',
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  enquiry_id uuid references public.enquiries(id) on delete set null,
  applicant_name text not null,
  applicant_email text not null,
  status text not null default 'draft',
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_school on public.enquiries(school_id);
create index if not exists idx_enquiries_status on public.enquiries(status);
create index if not exists idx_applications_school on public.applications(school_id);
create index if not exists idx_applications_status on public.applications(status);

create trigger enquiries_set_updated_at
before update on public.enquiries
for each row execute function public.set_updated_at();

create trigger applications_set_updated_at
before update on public.applications
for each row execute function public.set_updated_at();

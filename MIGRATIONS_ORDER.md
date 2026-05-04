# Kids School Management Platform — Migration Order (Supabase/Postgres)

> **Purpose**: This file defines the **recommended migration order** to avoid common issues with:
> - foreign key dependency failures
> - missing helper functions/triggers
> - RLS policy references to non-existent functions
> - bucket/policy ordering problems
>
> **Use with**:
> - `BASE_REQUIREMENTS.md`
> - `IMPLEMENTATION_CONTRACT.md`
>
> **Notes**
> - Prefer **small, incremental migrations** (one domain at a time).
> - Apply migrations in timestamp order (Supabase does this automatically).
> - If you change a referenced function, create a new migration that updates it.
>
---

## 0) Naming Convention

Use numeric timestamps for ordering (example):

```txt
supabase/migrations/
  2026050201_extensions.sql
  2026050202_triggers.sql
  2026050203_tenant_core.sql
  2026050204_identity_rbac.sql
  2026050205_people_sis.sql
  2026050206_academics.sql
  2026050207_admissions.sql
  2026050208_billing.sql
  2026050209_messaging.sql
  2026050210_attendance.sql
  2026050211_audit.sql
  2026050212_rls_helpers.sql
  2026050213_rls_policies_core.sql
  2026050214_rls_policies_domain.sql
  2026050215_indexes_constraints.sql
  2026050216_seed_dev.sql
```

> Tip: Keep seed data in its own migration (dev only) or use a script.

---

## 1) Ordered Migration Plan (Step-by-step)

### Step 1 — Extensions
**File**: `*_extensions.sql`

```sql
create extension if not exists "pgcrypto";
```

**Why**: enables `gen_random_uuid()` for primary keys.

---

### Step 2 — Common triggers & utility functions
**File**: `*_triggers.sql`

Include:
- `set_updated_at()` trigger function
- any shared helpers you need early

```sql
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;
```

---

### Step 3 — Tenant core (schools)
**File**: `*_tenant_core.sql`

Create:
- `schools`
- triggers on `schools`

**Dependency**: `set_updated_at()` exists.

---

### Step 4 — Identity + RBAC
**File**: `*_identity_rbac.sql`

Create:
- `user_profiles` (references `auth.users`)
- `roles`
- `permissions`
- `role_permissions`
- `user_roles` (references `schools` + `auth.users`)

**Dependency**:
- `schools` exists

---

### Step 5 — People (Staff/Parents/Students + link tables)
**File**: `*_people_sis.sql`

Create:
- `staff` (FK: `schools`, `auth.users`)
- `parents` (FK: `schools`, optional FK to `auth.users`)
- `students` (FK: `schools`)
- `student_guardians` (FK: `schools`, `students`, `parents`)

**Dependency**:
- `schools` exists

---

### Step 6 — Academics (Years/Classes/Assignments/Enrollments)
**File**: `*_academics.sql`

Create:
- `academic_years` (FK: `schools`)
- `classes` (FK: `schools`, `academic_years`)
- `class_teachers` (FK: `schools`, `classes`, `staff`)
- `enrollments` (FK: `schools`, `students`, `classes`)

**Dependency**:
- `staff`, `students` exist

---

### Step 7 — Admissions
**File**: `*_admissions.sql`

Create:
- `enquiries` (FK: `schools`)
- `applications` (FK: `schools`, optional FK to `enquiries`)
- `application_documents` (FK: `schools`, `applications`)
- `offers` (FK: `schools`, `applications`)

**Dependency**:
- `schools` exists

---

### Step 8 — Billing
**File**: `*_billing.sql`

Create:
- `fee_plans` (FK: `schools`)
- `invoices` (FK: `schools`, optional FK to `parents`, `students`)
- `invoice_items` (FK: `invoices`)
- `payments` (FK: `schools`, `invoices`)
- `receipts` (FK: `schools`, `payments`)

**Dependency**:
- `parents`, `students` exist

---

### Step 9 — Messaging
**File**: `*_messaging.sql`

Create:
- `conversations` (FK: `schools`)
- `conversation_members` (FK: `conversations`, `auth.users`)
- `messages` (FK: `conversations`, `auth.users`)
- `announcements` (FK: `schools`)

**Dependency**:
- `schools` exists

---

### Step 10 — Attendance
**File**: `*_attendance.sql`

Create:
- `attendance_sessions` (FK: `schools`, `classes`, `auth.users`)
- `attendance_entries` (FK: `attendance_sessions`, `students`)

**Dependency**:
- `classes`, `students` exist

---

### Step 11 — Audit
**File**: `*_audit.sql`

Create:
- `audit_log` (FK: `schools`, optional FK to `auth.users`)

**Dependency**:
- `schools` exists

---

### Step 12 — RLS helper functions
**File**: `*_rls_helpers.sql`

Create:
- `is_school_member(school_id)`
- `has_role(school_id, role_code)`

**Dependency**:
- `user_roles`, `roles` exist

---

### Step 13 — Enable RLS + core policies
**File**: `*_rls_policies_core.sql`

Enable RLS and add policies for:
- `schools` (admin-only)
- `user_profiles` (self read/update)
- RBAC tables:
  - `roles`, `permissions`, `role_permissions` (super_admin only)
  - `user_roles` (school_admin manage)

**Dependency**:
- RLS helper functions exist (Step 12)

---

### Step 14 — Enable RLS + domain policies
**File**: `*_rls_policies_domain.sql`

Enable RLS and add policies for tenant tables:
- People: `staff`, `parents`, `students`, `student_guardians`
- Academics: `academic_years`, `classes`, `class_teachers`, `enrollments`
- Admissions: `enquiries`, `applications`, `application_documents`, `offers`
- Billing: `fee_plans`, `invoices`, `invoice_items`, `payments`, `receipts`
- Messaging: `conversations`, `conversation_members`, `messages`, `announcements`
- Attendance: `attendance_sessions`, `attendance_entries`
- Audit: `audit_log` (read admin-only; write service role)

**Dependency**:
- All domain tables exist
- RLS helper functions exist

---

### Step 15 — Indexes, unique constraints, and check constraints
**File**: `*_indexes_constraints.sql`

Add indexes for performance:
- Common: `school_id`
- Join tables: `student_guardians(student_id, parent_id)`, `class_teachers(class_id, staff_id)`
- Query-heavy: `invoices(parent_id, status)`, `messages(conversation_id, created_at)`

Add constraints:
- Unique session per class per date:
  - `attendance_sessions (class_id, session_date)` unique
- Guardian link uniqueness:
  - `student_guardians (student_id, parent_id)` unique

Optional check constraints:
- status fields (later)

---

### Step 16 — Dev Seed Data (optional)
**File**: `*_seed_dev.sql` (dev only)

Insert:
- 1 school
- base roles/permissions
- assign `school_admin` to your dev user
- optionally add sample student/parent/class/invoice

---

## 2) Recommended File Grouping (Domain-by-domain)

If you prefer more granular migrations, split Step 14 into per-domain policy files:

```txt
*_rls_people.sql
*_rls_academics.sql
*_rls_admissions.sql
*_rls_billing.sql
*_rls_messaging.sql
*_rls_attendance.sql
*_rls_audit.sql
```

---

## 3) Dependency Graph (Quick Reference)

```txt
Extensions
  -> Triggers/Helpers
    -> Schools
      -> RBAC
        -> People (parents/students/staff)
          -> Academics (years/classes/enrollments)
          -> Admissions
          -> Billing
          -> Messaging
          -> Attendance
      -> Audit

RBAC -> RLS Helpers -> RLS Policies (core + domain)
Domain Tables -> Indexes/Constraints
```

---

## 4) RLS Policy Ordering Rules (Avoid Pitfalls)

1. Create **functions** referenced by policies **before** creating policies.
2. Enable RLS **before** creating policies.
3. When updating RLS functions:
   - create a new migration that `create or replace function ...`
4. If you use `auth.uid()` in functions, ensure it is `stable` SQL.

---

## 5) Storage Policy Ordering (if using Storage RLS)

If you also apply storage policies:

1. Create buckets (manual in Supabase UI OR via SQL if supported)
2. Enable RLS/policies for `storage.objects`
3. Ensure object key prefix includes `{schoolId}/...`

---

## 6) Verification Checklist (After Applying Migrations)

- [ ] All tables created successfully
- [ ] All foreign keys valid
- [ ] RLS enabled on tenant tables
- [ ] Policies exist and do not error on creation
- [ ] Seed data inserted (if used)
- [ ] Basic queries work for:
  - admin (full school access)
  - parent (only linked students/invoices)
  - teacher (only assigned classes)

---

## 7) Suggested Next Output (Optional)

If you want, request:
- `RLS_POLICIES_FULL.sql` (complete policies for every table)
- `SEED_DEV.sql` (full seed data)
- `MIGRATIONS/` generated as multiple files exactly matching this order

---

## 8) Pre-Rollback Safety Checks (Do this BEFORE any rollback)

> **Goal**: prevent data loss, prevent lockouts, and ensure you can recover.
> These checks apply to **local**, **staging**, and **production** environments.

### 9.1 Classify Environment & Risk

1. **Confirm environment**
   - Local dev / preview
   - Shared dev
   - Staging
   - Production

2. **Decide rollback approach**
   - **Production/Staging** → Prefer **forward-fix** migration (non-destructive)
   - **Local** → You may reset/drop if data is disposable

3. **Confirm impact scope**
   - Schema only (policies, functions, indexes)
   - Data + schema (columns, constraints, deletes)

---

### 9.2 Backups & Recovery

Before destructive actions:

- **Ensure a backup exists** (or take one now)
  - Verify you can restore it (at least to a separate environment)
- **Export critical tenant data** (optional but recommended)
  - parents, students, enrollments, invoices, payments

If you cannot confirm backup/restore → **stop** and use forward-fix.

---

### 9.3 Migration State & Drift Checks

1. **Identify which migration(s) caused the issue**
   - Note migration file name(s) and timestamp order
2. **Check current DB state**
   - Which tables/policies/functions exist
   - Whether the migration partially applied
3. **Detect drift** (schema differs from migrations)
   - If drift exists, prefer forward-fix or re-baseline carefully

---

### 9.4 Access & Lockout Prevention (RLS-specific)

Bad RLS can lock you out. Before changing RLS/policies:

1. **Confirm you have privileged access**
   - Supabase dashboard access and/or service role key for server operations
2. **Have an emergency break-glass plan (dev/staging)**
   - A safe way to temporarily disable RLS for a table to recover:

```sql
-- DEV/STAGING ONLY: temporary recovery
alter table public.table_name disable row level security;
-- fix policies
alter table public.table_name enable row level security;
```

3. **Verify helper functions exist**
   - `is_school_member(...)`, `has_role(...)` used by policies

---

### 9.5 Data Loss Checklist (Destructive Rollbacks)

If you are about to drop or alter anything:

- [ ] List affected tables/columns
- [ ] Confirm whether any production data exists in those tables
- [ ] Confirm you have an export/backup
- [ ] Confirm app is in maintenance mode (if production)
- [ ] Confirm you can redeploy quickly

---

### 9.6 Dry-Run / Preview SQL

For any rollback SQL script:

1. Read it end-to-end and ensure it only targets intended schema
2. Replace hard-coded names with correct schema/table names
3. Prefer `IF EXISTS` guards

Example safety guards:

```sql
-- safe-ish drops
begin;
  drop policy if exists "policy_name" on public.table_name;
  drop index if exists public.index_name;
  alter table public.table_name drop constraint if exists constraint_name;
commit;
```

> Use `BEGIN/COMMIT` for manual scripts so you can `ROLLBACK` if something looks wrong.

---

### 9.7 Post-Rollback Verification (Immediate)

After any rollback/forward-fix:

- [ ] Re-run a small set of smoke tests:
  - admin can list students
  - parent can only see linked students
  - teacher can access assigned class
- [ ] Verify critical policies still exist and are correct
- [ ] Verify PDFs are still downloadable via signed URLs
- [ ] Confirm audit logging still writes events

---


## 9) Rollback Instructions (When a Migration Goes Wrong)

> **Goal**: safely recover when a migration fails or introduces breaking changes.
>
> **Important**
> - Postgres/Supabase migrations are typically **append-only**: you fix forward with a new migration.
> - Only use destructive rollbacks (drop/restore) in **local/dev** environments.
> - For production, prefer **forward-fix** migrations.

### 9.1 Rollback Strategy Options

#### Option A — Forward Fix (Recommended for all environments)
Use when:
- Migration already applied in shared/staging/prod
- You cannot safely drop objects without data loss

Approach:
1. Create a **new migration** that reverses or corrects the change.
2. Keep history intact (no rewriting old migrations).

Examples:
- If a column type was wrong → create a migration to `alter table ... alter column ... type ... using ...`
- If a policy was wrong → create a migration to `drop policy ...` then `create policy ...`
- If a function was wrong → `create or replace function ...`

#### Option B — Down Migration File (Dev-only)
Use when:
- You want a paired `down.sql` for local development
- You control the environment and data does not matter

Approach:
- Create a file `*_rollback_<name>.sql` that contains the **reverse operations**.
- Apply manually only in local environments.

#### Option C — Database Reset (Local Dev fastest)
Use when:
- Local database only
- You want a clean slate quickly

Approach (Supabase local):
- Reset the local DB, then re-run migrations.

---

### 9.2 Safe Rollback Order (Reverse Dependencies)
If you must revert by dropping objects (local only), reverse the dependency graph:

1. **Policies** (drop policies first)
2. **RLS enablement** (optional disable)
3. **Indexes/constraints**
4. **Domain tables** (attendance, messaging, billing, admissions, academics, people)
5. **RBAC tables**
6. **Tenant tables**
7. **Helper functions/triggers**
8. **Extensions** (rarely needed)

---

### 9.3 Rollback Playbooks

#### Playbook 1 — Migration failed halfway (transaction aborted)
Symptoms:
- Some objects created, others not

Steps:
1. Identify what was created:
   - check `schema` objects (tables, functions, policies)
2. Write a **cleanup migration** (recommended) or run cleanup SQL locally.
3. Re-run a corrected migration.

Local cleanup patterns:
- `drop policy if exists ... on ...;`
- `drop trigger if exists ... on ...;`
- `drop function if exists ...;`
- `drop table if exists ... cascade;`

#### Playbook 2 — Bad RLS policy blocks access
Symptoms:
- App suddenly gets 401/403 or empty reads

Steps:
1. Create a new migration that:
   - `drop policy if exists <policy_name> on <table>;`
   - re-create corrected policy
2. If locked out in dev:
   - temporarily disable RLS on that table:
     `alter table <table> disable row level security;`
   - then fix policy and re-enable.

#### Playbook 3 — Wrong column/constraint shipped
Steps:
1. Forward-fix migration:
   - `alter table ... drop constraint if exists ...;`
   - `alter table ... add constraint ...;`
   - or `alter table ... add column ...;`
   - or `alter table ... alter column ... type ... using ...;`

---

### 9.4 Practical Rollback SQL Snippets (Local/Dev)

#### Drop a policy
```sql
drop policy if exists "policy_name" on public.table_name;
```

#### Disable / Enable RLS (temporary)
```sql
alter table public.table_name disable row level security;
-- fix policies
alter table public.table_name enable row level security;
```

#### Drop an index
```sql
drop index if exists public.index_name;
```

#### Drop a constraint
```sql
alter table public.table_name drop constraint if exists constraint_name;
```

#### Drop a table (dangerous)
```sql
drop table if exists public.table_name cascade;
```

#### Restore a function
```sql
create or replace function public.fn_name(...) returns ... as $$
  -- corrected body
$$ language sql stable;
```

---

### 9.5 Supabase Local CLI Rollback Notes

If you are using Supabase locally:
- The fastest rollback is often a **full reset** of the local DB, then reapply migrations.
- Keep seed scripts idempotent where possible.

Recommended dev workflow:
1. Run migrations
2. If broken: reset local DB
3. Fix migration by adding a new migration
4. Re-run migrations

---

### 9.6 Production Safety Rules

- Never drop tables or columns in production unless you have:
  - backups
  - a data migration plan
  - verified the impact
- Prefer:
  - additive changes (new columns)
  - backward compatible changes
  - feature flags in the app
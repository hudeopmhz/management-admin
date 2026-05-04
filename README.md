# Kids School Management Platform

Slice 1 implementation focuses on portal authentication, RBAC foundations, and a basic dashboard shell.

## Prerequisites

- Node.js 20+
- npm (bundled with Node.js)
- Supabase project (hosted)

No admin-level local install steps are required.

## Setup

1. Install dependencies:

   npm install

2. Copy env template and fill values:

   copy .env.example .env

3. Configure portal app env file:

   copy .env.example apps\\portal-web\\.env.local

4. Set required values in apps/portal-web/.env.local:

   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   - DEV_ADMIN_USER_ID (optional for seed role assignment)
   - ENABLE_DASHBOARD_AUDIT=0 (recommended on restricted networks)

## Apply migrations (lightweight)

Option A (if Supabase CLI already available):

1. Run migration SQL in order from supabase/migrations.
2. Use your existing Supabase workflow (db push/reset) to apply files.

Option B (no local CLI required):

1. Open Supabase Dashboard -> SQL Editor.
2. Execute files from supabase/migrations in filename order.
3. Before running seed migration, optionally set admin user id:

   set local app.dev_admin_user_id = '<auth-user-uuid>';

## Run from repo root

Use these from the repository root:

- npm run dev
- npm run dev:insecure (only if your managed network injects TLS certificates and local API calls fail)
- npm run build
- npm run start

Portal-specific aliases also work:

- npm run dev:portal
- npm run build:portal
- npm run start:portal

Then open the local URL shown in terminal (normally http://localhost:3000).

If you see `SELF_SIGNED_CERT_IN_CHAIN` during local development, use `npm run dev:insecure` for local testing only.
Do not use insecure TLS settings in production.

## Vercel (later)

When importing this repository in Vercel:

1. Framework preset: Next.js
2. Root Directory: apps/portal-web
3. Install Command: npm install
4. Build Command: npm run build
5. Output Directory: leave default for Next.js

Add environment variables in Vercel project settings:

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- DEV_ACTIVE_SCHOOL_ID (optional)

## Slice 1 included

- Login page with Supabase Auth
- Middleware-protected portal routes
- RBAC tables and seed
- Role-based sidebar placeholders
- GET /api/auth/me
- audit_log table and server helper

## Slice 2 included

- Staff and Parent tables with invite tracking
- Admin staff and parent management pages
- APIs for staff create/list and parent create/list
- Parent invite send endpoint and invite acceptance flow

Apply new Slice 2 SQL files in order:

- supabase/migrations/2026050307_people_phase1.sql
- supabase/migrations/2026050308_people_phase1_rls.sql
- supabase/migrations/2026050309_people_phase1_grants.sql
- supabase/migrations/2026050310_parent_invite_accept.sql
- supabase/migrations/2026050311_rls_helper_security_definer.sql
- supabase/migrations/2026050312_parent_invite_accept_fix_ambiguous.sql
- supabase/migrations/2026050321_parent_invite_assign_parent_role_fix.sql
- supabase/migrations/2026050322_parent_membership_auto_heal.sql

New admin pages:

- /admin/staff
- /admin/parents
- /invite/accept?token=...

## Slice 3 included

- Public enquiry form page and endpoint
- Registrar admissions enquiry pipeline (list/filter/status update)
- Application foundation endpoint and conversion from enquiry

Apply new Slice 3 SQL files in order:

- supabase/migrations/2026050313_admissions_foundation.sql
- supabase/migrations/2026050314_admissions_rls.sql
- supabase/migrations/2026050315_admissions_grants.sql
- supabase/migrations/2026050316_enquiries_public_insert_rls_fix.sql
- supabase/migrations/2026050317_enquiries_insert_policy_hard_fix.sql

New admissions pages:

- /enquiry
- /staff/admissions/enquiries

## Slice 4 included

- Students CRUD foundation
- Guardian linking foundation
- Academic years and classes setup
- Class teacher assignment
- Enrollment foundation

Apply new Slice 4 SQL files in order:

- supabase/migrations/2026050318_sis_academics_enrollments_foundation.sql
- supabase/migrations/2026050319_sis_academics_enrollments_rls.sql
- supabase/migrations/2026050320_sis_academics_enrollments_grants.sql

New SIS and Academics pages:

- /admin/students
- /admin/academics

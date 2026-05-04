# Kids School Management Platform — Copilot Prompt Pack (Third Companion)

> **Purpose**: Copy/paste prompts into **VS Code GitHub Copilot** (Chat or Inline) to implement the project in small, safe increments.
> Pair this with:
> - `BASE_REQUIREMENTS.md` (what to build)
> - `IMPLEMENTATION_CONTRACT.md` (API/DB/RLS contract)
>
> **How to use**
> 1) Open your repo in VS Code.
> 2) Keep `BASE_REQUIREMENTS.md` + `IMPLEMENTATION_CONTRACT.md` open.
> 3) Use prompts below **module-by-module** and **slice-by-slice**.
> 4) After each slice, run the app, verify acceptance criteria, commit.

---

## 0) Universal Prompt Template (use every time)

Copy this template and fill placeholders.

```text
You are helping me implement a Kids School Management Platform.
Repo structure:
- apps/public-web (Next.js)
- apps/portal-web (Next.js)
- packages/shared (types, zod)
- packages/ui (components)

Constraints:
- Use TypeScript.
- Use Next.js App Router.
- Use Supabase (Auth + Postgres + Storage) with RLS.
- Implement RBAC + ABAC checks.
- Add audit logging for sensitive actions.
- No hard-coded school_id; always derive from request/context.

Task:
[DESCRIBE EXACT TASK]

Files to create/modify:
- [LIST FILE PATHS]

Acceptance criteria:
- [LIST TESTABLE OUTCOMES]

Please:
- Generate code that compiles.
- Include Zod validation.
- Include authorization checks (RBAC + ABAC).
- Include error handling.
- Include minimal tests if requested.
- Keep changes minimal and focused.
```

---

## 1) Repo & Setup Prompts

### 1.1 Create monorepo structure (Next.js + shared packages)
```text
Task: Create a monorepo structure with two Next.js apps (public-web and portal-web) and two packages (shared, ui).
Use pnpm (preferred) or npm.
Add basic lint/format scripts.
Provide exact commands and create minimal working pages for both apps.
```

### 1.2 Configure Tailwind + shadcn/ui in both apps
```text
Task: Configure Tailwind CSS and shadcn/ui in both apps/public-web and apps/portal-web.
Create a shared UI button and card in packages/ui and consume it in both apps.
```

### 1.3 Add Supabase client wrappers
```text
Task: Create reusable Supabase client utilities.
- Browser client for client components
- Server client for route handlers/server components
Add utilities in packages/shared or apps/portal-web/lib.
Include .env.example entries.
```

---

## 2) Auth & Session Prompts (Phase 0)

### 2.1 Portal auth pages (login + logout)
```text
Task: Implement portal authentication pages.
- /login page with email + password
- logout action
- show error messages for invalid login
Use Supabase Auth.
Add redirect to /dashboard after login.
```

### 2.2 Middleware route protection
```text
Task: Add Next.js middleware to protect portal routes.
Rules:
- Unauthenticated users redirect to /login
- Authenticated users can access /dashboard
- Add a placeholder /403 page for forbidden access
```

### 2.3 /api/auth/me endpoint
```text
Task: Implement GET /api/auth/me to return current user profile, roles, and current school context.
Return shape:
{ data: { user, profile, schools[], activeSchool, roles[] } }
Include proper error codes.
```

---

## 3) Tenant + RBAC Foundation Prompts (Phase 0)

### 3.1 Create core RBAC schema migrations
```text
Task: Create Supabase SQL migrations for:
- schools
- user_profiles
- roles
- permissions
- role_permissions
- user_roles
Include updated_at triggers.
Provide migration file(s) under supabase/migrations.
```

### 3.2 Seed roles & permissions
```text
Task: Create a seed script that inserts base roles:
- super_admin, school_admin, registrar, teacher, accountant, content_manager, parent, student
Insert a minimal set of permissions (read/write by module).
Assign school_admin role to my dev user for the seeded school.
```

### 3.3 Role-based navigation config
```text
Task: Implement role-based navigation in portal-web.
Create navConfig mapping role -> nav items.
Render a sidebar that shows only allowed items.
Block routes if user lacks required permission.
```

---

## 4) Audit Logging Prompts (Phase 0)

### 4.1 Audit table + write helper
```text
Task: Create audit_log table migration and a server-side helper function logAuditEvent(action, entity, entityId, metadata).
Write audit events for create/update/delete.
Place helper in apps/portal-web/lib/audit.ts.
```

### 4.2 Add audit to a sample endpoint
```text
Task: Add audit logging to an existing endpoint (e.g., creating a parent or staff).
Record action: parent.create and metadata includes source, requestId.
```

---

## 5) Admin — User Management Prompts (Phase 1)

### 5.1 Staff CRUD (minimal)
```text
Task: Implement Staff Management pages and APIs.
UI:
- /admin/staff list (table with search)
- /admin/staff/new create form
API:
- GET /api/schools/:schoolId/staff
- POST /api/schools/:schoolId/staff
DB:
- staff table migration
Security:
- only school_admin can create staff
- staff rows scoped by school_id
Add audit events staff.create, staff.update.
```

### 5.2 Parent CRUD + invite
```text
Task: Implement Parent Management pages and APIs.
UI:
- /admin/parents list
- /admin/parents/new create parent by email
- invite button on parent row
API:
- POST /api/schools/:schoolId/parents
- POST /api/schools/:schoolId/parents/:parentId/invite
DB:
- parents table migration
Flow:
- create parent record with email
- create invite token record
- send email (stub OK for now) and show success UI
Add audit parent.create, parent.invite.send.
```

### 5.3 Invite acceptance page
```text
Task: Implement /invite/accept page in portal-web.
Input: token.
Steps:
- validate token
- allow user to set password and create/confirm Supabase auth user
- link parents.user_id to auth.users.id
- mark invite used
Redirect to parent dashboard.
Add audit parent.invite.accept.
```

---

## 6) SIS Prompts (Phase 3)

### 6.1 Student CRUD
```text
Task: Implement Student Management.
UI:
- /admin/students list
- /admin/students/new create
API:
- GET/POST /api/schools/:schoolId/students
DB:
- students table migration
Security:
- school_admin and registrar can create
- parents can read only linked students (ABAC)
Add audit student.create, student.update.
```

### 6.2 Guardian linking (Parent ↔ Student)
```text
Task: Implement guardian linking.
DB:
- student_guardians table migration
UI:
- on student detail page add 'Link Parent' modal
API:
- POST /api/schools/:schoolId/students/:studentId/guardians
Rules:
- Only school_admin/registrar can link
- Parent reads student only if linked
Add audit guardian.link and guardian.unlink.
```

### 6.3 Academics setup (Year + Classes)
```text
Task: Implement academic setup.
DB:
- academic_years, classes migrations
UI:
- /admin/academics/years
- /admin/academics/classes
API:
- POST/GET /api/schools/:schoolId/academic-years
- POST/GET /api/schools/:schoolId/classes
Add audit for create/update.
```

### 6.4 Teacher assignment to class
```text
Task: Implement class teacher assignments.
DB:
- class_teachers migration
UI:
- on class detail page add 'Assign Teacher'
API:
- POST /api/schools/:schoolId/classes/:classId/teachers
ABAC:
- teacher can access only assigned classes
Add audit class.teacher.assign.
```

### 6.5 Enrollment (Student -> Class)
```text
Task: Implement enrollments.
DB:
- enrollments migration
UI:
- create enrollment on student page
API:
- POST/GET /api/schools/:schoolId/enrollments
Rules:
- One active enrollment per student per academic year (enforce constraint if possible)
Add audit enrollment.create.
```

---

## 7) Admissions Prompts (Phase 2)

### 7.1 Public enquiry form -> DB
```text
Task: Implement public enquiry form in apps/public-web.
- Add /enquiry page with form fields: full_name, email, phone, message
- Validate with Zod
- Submit to POST /api/schools/:schoolId/enquiries (choose a default school for MVP or pass school slug)
DB:
- enquiries migration
Add audit enquiry.create.
```

### 7.2 Registrar pipeline UI
```text
Task: Implement Registrar Enquiries UI.
UI:
- /staff/admissions/enquiries list with status filter
- enquiry detail page with notes and status update
API:
- GET /api/schools/:schoolId/enquiries
- PATCH /api/schools/:schoolId/enquiries/:enquiryId
Add audit enquiry.update.
```

### 7.3 Application + documents
```text
Task: Implement Applications.
DB:
- applications + application_documents migrations
UI:
- convert enquiry to application
- upload documents (private storage)
API:
- POST /api/schools/:schoolId/applications
- POST /api/schools/:schoolId/applications/:applicationId/documents
Security:
- registrar only
Add audit application.create and application.document.upload.
```

### 7.4 Offer + Contract PDF
```text
Task: Implement offer generation.
DB:
- offers migration with contract_file_path
API:
- POST /api/schools/:schoolId/applications/:applicationId/offer
Implementation:
- generate contract HTML template
- render to PDF
- upload to contracts bucket
- store file path
UI:
- contract preview/download button
Add audit offer.create and contract.pdf.generate.
```

### 7.5 Convert accepted offer to enrollment
```text
Task: Convert accepted offer to enrollment.
API:
- POST /api/schools/:schoolId/applications/:applicationId/convert-to-enrollment
Steps:
- create student record
- link parent guardian
- create enrollment draft
- mark application/offer accepted
Add audit offer.accept and enrollment.create.
```

---

## 8) Billing Prompts (Phase 4)

### 8.1 Fee plans
```text
Task: Implement Fee Plan management.
DB:
- fee_plans migration
UI:
- /staff/billing/fee-plans list + create
API:
- POST/GET /api/schools/:schoolId/fee-plans
Security:
- accountant or school_admin
Add audit feeplan.create and feeplan.update.
```

### 8.2 Invoice creation (manual) + items
```text
Task: Implement invoice creation.
DB:
- invoices + invoice_items migrations
UI:
- /staff/billing/invoices list
- create invoice form (select parent, optional student, add items)
API:
- POST /api/schools/:schoolId/invoices
- GET /api/schools/:schoolId/invoices
Rules:
- calculate totals server-side
- set status issued when finalized
Add audit invoice.create.
```

### 8.3 Invoice PDF generation
```text
Task: Implement invoice PDF generation.
API:
- POST /api/schools/:schoolId/invoices/:invoiceId/pdf
Implementation:
- build invoice HTML template
- render to PDF
- upload to invoices bucket
- store invoices.pdf_file_path
UI:
- download invoice button using signed URL endpoint
Add audit invoice.pdf.generate and file.download when downloaded.
```

### 8.4 Manual payments + receipt PDF
```text
Task: Implement manual payment recording + receipt.
DB:
- payments + receipts migrations
UI:
- on invoice detail: record payment modal (method, amount)
API:
- POST /api/schools/:schoolId/invoices/:invoiceId/payments
- POST /api/schools/:schoolId/payments/:paymentId/receipt-pdf
Rules:
- update invoice status to paid when total payments >= invoice total
Add audit payment.record and receipt.pdf.generate.
```

---

## 9) Messaging Prompts (Phase 5)

### 9.1 Conversation creation + membership
```text
Task: Implement conversations.
DB:
- conversations + conversation_members migrations
API:
- POST/GET /api/schools/:schoolId/conversations
Rules:
- conversation members enforced
UI:
- messages inbox page
Add audit conversation.create.
```

### 9.2 Messages + attachments
```text
Task: Implement messages.
DB:
- messages migration
UI:
- message thread page with send box
- attachment upload
API:
- GET/POST /api/schools/:schoolId/conversations/:conversationId/messages
Security:
- only conversation members can read/write
Add audit message.send.
```

### 9.3 Announcements
```text
Task: Implement announcements.
DB:
- announcements migration
UI:
- create announcement form with audience: school/class/role
API:
- POST/GET /api/schools/:schoolId/announcements
Security:
- content_manager or school_admin
Add audit announcement.create.
```

---

## 10) Attendance Prompts (Phase 6)

### 10.1 Attendance session + entries
```text
Task: Implement attendance.
DB:
- attendance_sessions + attendance_entries migrations
UI:
- teacher: /staff/attendance/classes -> select class -> mark roll for date
API:
- POST /api/schools/:schoolId/attendance/sessions
- POST /api/schools/:schoolId/attendance/sessions/:sessionId/entries
Rules:
- only teachers assigned to class can create session
- enforce unique (class_id, session_date)
Add audit attendance.session.create and attendance.entry.update.
```

### 10.2 Parent attendance summary
```text
Task: Implement parent attendance summary.
UI:
- parent: /parent/children/:studentId/attendance
API:
- GET /api/schools/:schoolId/students/:studentId/attendance
ABAC:
- parent can only access linked student
```

---

## 11) Storage & Signed URL Prompts

### 11.1 Presigned upload endpoint
```text
Task: Implement POST /api/files/presign-upload.
Inputs: bucket, schoolId, path, contentType
Outputs: signed upload URL + final file_path
Rules:
- validate bucket and path prefix starts with {schoolId}/
- restrict by role (only staff for certain buckets)
Add audit file.upload.
```

### 11.2 Signed download endpoint
```text
Task: Implement GET /api/files/:fileId/download.
Inputs: file_path (or fileId mapping)
Output: signed download URL
Rules:
- verify ABAC: parent can download only own contracts/invoices/receipts
- staff/admin can download within school
Add audit file.download.
```

---

## 12) RLS Prompt Pack (Supabase)

### 12.1 Generate RLS policies for all tables
```text
Task: Write Supabase RLS policies for all tenant tables.
Principles:
- school isolation by school_id
- allow read for school members
- allow parent read only for linked students/invoices/messages
- allow teacher write only for assigned class attendance
- restrict audit_log writes to service role only
Deliver SQL migration file with enable rls + policies.
```

---

## 13) Tests Prompt Pack

### 13.1 ABAC test: parent cannot access other student
```text
Task: Add an integration test that verifies ABAC.
Setup: two parents, two students, only one link.
Assert: parent A cannot fetch student B details (FORBIDDEN or empty).
Use Vitest or Playwright API tests.
```

### 13.2 Messaging membership test
```text
Task: Add test ensuring only conversation members can read messages.
Setup: create conversation with members A and B.
Assert: user C cannot read.
```

---

## 14) UI Prompt Pack (Reusable Patterns)

### 14.1 Data table component
```text
Task: Create a reusable DataTable component.
Features:
- columns config
- search input
- pagination
- loading/empty/error states
Use it for students/parents/invoices lists.
```

### 14.2 Form wrapper with Zod + React Hook Form
```text
Task: Create a reusable form wrapper that binds React Hook Form with Zod schemas.
Include:
- field-level validation messages
- submit loading state
- server error banner
Use for all create/edit pages.
```

---

## 15) Release Checklist Prompt

### 15.1 Deployment readiness checklist
```text
Task: Create a DEPLOYMENT.md with:
- environment variables list
- Supabase migrations steps
- seeding instructions
- Vercel deploy steps
- basic smoke tests after deploy
```

---

## 16) Copilot “One-Slice” Macro Prompts (use for weekly milestones)

### 16.1 Slice 1: Auth + RBAC + Dashboard
```text
Implement Slice 1:
- login
- middleware protection
- roles table + user_roles
- role-based sidebar
- dashboard page showing different widgets by role
Add audit_log skeleton.
Provide migrations + UI + APIs.
```

### 16.2 Slice 2: Parent invite + parent dashboard
```text
Implement Slice 2:
- admin parents CRUD
- invite flow + accept invite
- parent dashboard showing placeholder 'My Children'
Enforce ABAC scaffolding.
```

### 16.3 Slice 3: Student + guardian + parent my children
```text
Implement Slice 3:
- student CRUD
- guardian linking
- parent 'My Children' list showing linked students
Add basic ABAC test.
```

### 16.4 Slice 4: Invoices + PDF download
```text
Implement Slice 4:
- invoice create/list/detail
- invoice PDF generation and storage
- parent invoice list and signed download
Add audit events.
```

---

## 17) Notes for Best Results with Copilot

- Always specify **exact file paths**.
- Ask Copilot to make **small PR-sized changes**.
- Require **acceptance criteria**.
- Require **Zod schema + route guard** per feature.
- Commit after each slice.
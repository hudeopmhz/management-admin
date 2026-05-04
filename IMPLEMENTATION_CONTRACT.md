# Kids School Management Platform — Companion Implementation Contract

> **Purpose**: Companion document to `BASE_REQUIREMENTS.md`.
> This file defines the **implementation contract**: API surface, data model checklist, RLS/authorization rules, storage conventions, background jobs, events/audit, and testing requirements.
>
> **Target Stack (recommended)**
> - Next.js (App Router) + TypeScript
> - Supabase (Postgres + Auth + Storage + RLS)
> - Next.js Route Handlers as BFF (`/api/...`) OR tRPC (optional)
>
> **Key Idea**: Modular monolith with clear domain boundaries.

---

## 0. Conventions

### 0.1 IDs & Fields
- All primary keys: `uuid` (generated server-side)
- Every tenant-scoped table includes `school_id uuid not null`
- Timestamps: `created_at timestamptz default now()`, `updated_at timestamptz default now()`
- Soft-delete (optional later): `deleted_at timestamptz`

### 0.2 File Storage Convention
All buckets are **private**. Store only the `file_path` in DB.

```txt
{schoolId}/contracts/{offerId}.pdf
{schoolId}/invoices/{invoiceId}.pdf
{schoolId}/receipts/{receiptId}.pdf
{schoolId}/attachments/{conversationId}/{messageId}/{filename}
{schoolId}/applications/{applicationId}/{docType}/{filename}
```

### 0.3 Status Values (canonical)
Use enums via check constraints later; for now use string values consistently.

```txt
Enquiry.status: new | contacted | applied | closed
Application.status: draft | submitted | review | offered | accepted | rejected
Offer.status: sent | accepted | expired
Enrollment.status: active | paused | ended
Invoice.status: draft | issued | paid | overdue | void
Payment.status: recorded | confirmed | failed | refunded
AttendanceEntry.status: present | absent | late
```

---

## 1. Domain Modules & Ownership

### 1.1 Module Ownership Map
- **IAM**: roles, permissions, user roles, access checks
- **Tenant/School**: school settings, academic years, classes
- **Admissions**: enquiries, applications, docs, offers/contracts
- **SIS**: student/parent/staff profiles, guardianship links, enrollments
- **Billing**: fee plans, invoices, payments, receipts
- **Messaging**: conversations, members, messages, announcements
- **Attendance**: sessions, entries
- **Files**: uploads, signed downloads
- **Audit**: audit log events

---

## 2. API Contract (REST-first)

> All endpoints are scoped by `schoolId` unless explicitly global.
> Use **Zod** validation for request payloads.
> Enforce **RBAC + ABAC** in every write endpoint.

### 2.1 Common Response Shapes

```ts
// Success
{ "data": any, "meta"?: any }

// Error
{ "error": { "code": string, "message": string, "details"?: any } }
```

### 2.2 Standard Error Codes

```txt
AUTH_REQUIRED
FORBIDDEN
TENANT_MISMATCH
VALIDATION_ERROR
NOT_FOUND
CONFLICT
RATE_LIMITED
INTERNAL_ERROR
```

---

## 3. API Endpoints by Module

### 3.1 Auth / Session
```txt
GET    /api/auth/me
POST   /api/auth/logout
POST   /api/auth/invite/accept
```

**Invite Accept Contract**
- Input: `token`, `password` (or magic-link based activation)
- Output: session established; `parents.user_id` or `staff.user_id` linked to `auth.users.id`

---

### 3.2 Schools / Tenant
```txt
POST   /api/schools                              (super_admin)
GET    /api/schools/:schoolId                    (school_member)
PATCH  /api/schools/:schoolId                    (school_admin)
GET    /api/schools/:schoolId/settings           (school_admin)
PATCH  /api/schools/:schoolId/settings           (school_admin)
```

---

### 3.3 IAM (Roles/Permissions/User Roles)
```txt
GET    /api/roles                                (super_admin)
GET    /api/permissions                          (super_admin)
GET    /api/schools/:schoolId/users              (school_admin)
POST   /api/schools/:schoolId/users              (school_admin)
PATCH  /api/schools/:schoolId/users/:userId      (school_admin)
POST   /api/schools/:schoolId/users/:userId/roles (school_admin)
DELETE /api/schools/:schoolId/users/:userId/roles/:roleId (school_admin)
GET    /api/schools/:schoolId/role-matrix        (school_admin)
```

**Notes**
- `POST /users` creates app-level profile, and optionally triggers invite email.
- Roles are assigned via `user_roles` scoped by `school_id`.

---

### 3.4 Admissions
```txt
POST   /api/schools/:schoolId/enquiries                   (public or registrar)
GET    /api/schools/:schoolId/enquiries                   (registrar)
GET    /api/schools/:schoolId/enquiries/:enquiryId        (registrar)
PATCH  /api/schools/:schoolId/enquiries/:enquiryId        (registrar)

POST   /api/schools/:schoolId/applications                (registrar)
GET    /api/schools/:schoolId/applications                (registrar)
GET    /api/schools/:schoolId/applications/:applicationId (registrar)
PATCH  /api/schools/:schoolId/applications/:applicationId (registrar)

POST   /api/schools/:schoolId/applications/:applicationId/documents (registrar)
POST   /api/schools/:schoolId/applications/:applicationId/offer      (registrar)
POST   /api/schools/:schoolId/applications/:applicationId/convert-to-enrollment (registrar)
```

**Offer Generation**
- Generates contract PDF → uploads to `contracts` bucket → stores path in `offers.contract_file_path`.

---

### 3.5 SIS (Students/Parents/Staff/Enrollment)
```txt
POST   /api/schools/:schoolId/students
GET    /api/schools/:schoolId/students
GET    /api/schools/:schoolId/students/:studentId
PATCH  /api/schools/:schoolId/students/:studentId

POST   /api/schools/:schoolId/parents
GET    /api/schools/:schoolId/parents
GET    /api/schools/:schoolId/parents/:parentId
PATCH  /api/schools/:schoolId/parents/:parentId
POST   /api/schools/:schoolId/parents/:parentId/invite

POST   /api/schools/:schoolId/students/:studentId/guardians
DELETE /api/schools/:schoolId/students/:studentId/guardians/:parentId

POST   /api/schools/:schoolId/staff
GET    /api/schools/:schoolId/staff
PATCH  /api/schools/:schoolId/staff/:staffId

POST   /api/schools/:schoolId/academic-years
GET    /api/schools/:schoolId/academic-years

POST   /api/schools/:schoolId/classes
GET    /api/schools/:schoolId/classes
PATCH  /api/schools/:schoolId/classes/:classId

POST   /api/schools/:schoolId/classes/:classId/teachers
DELETE /api/schools/:schoolId/classes/:classId/teachers/:staffId

POST   /api/schools/:schoolId/enrollments
GET    /api/schools/:schoolId/enrollments
PATCH  /api/schools/:schoolId/enrollments/:enrollmentId
```

**ABAC**
- Parent read endpoints must filter by `student_guardians` or `invoices.parent_id`.
- Teacher endpoints must filter by `class_teachers`.

---

### 3.6 Billing
```txt
POST   /api/schools/:schoolId/fee-plans
GET    /api/schools/:schoolId/fee-plans
PATCH  /api/schools/:schoolId/fee-plans/:feePlanId

POST   /api/schools/:schoolId/invoices
GET    /api/schools/:schoolId/invoices
GET    /api/schools/:schoolId/invoices/:invoiceId
PATCH  /api/schools/:schoolId/invoices/:invoiceId

POST   /api/schools/:schoolId/invoices/:invoiceId/pdf
POST   /api/schools/:schoolId/invoices/:invoiceId/payments
POST   /api/schools/:schoolId/payments/:paymentId/receipt-pdf
```

**Invoice PDF**
- Generate HTML template → render to PDF → upload to `invoices` bucket → store `invoices.pdf_file_path`.

---

### 3.7 Messaging & Announcements
```txt
POST   /api/schools/:schoolId/conversations
GET    /api/schools/:schoolId/conversations
GET    /api/schools/:schoolId/conversations/:conversationId

GET    /api/schools/:schoolId/conversations/:conversationId/messages
POST   /api/schools/:schoolId/conversations/:conversationId/messages

POST   /api/schools/:schoolId/announcements
GET    /api/schools/:schoolId/announcements
```

**Message Membership Rule**
- Sender must be a `conversation_member`.
- Read requires membership.

---

### 3.8 Attendance
```txt
POST   /api/schools/:schoolId/attendance/sessions
GET    /api/schools/:schoolId/attendance/sessions

POST   /api/schools/:schoolId/attendance/sessions/:sessionId/entries
GET    /api/schools/:schoolId/students/:studentId/attendance
```

**Constraints**
- Only one session per class per date.

---

### 3.9 Files
```txt
POST   /api/files/presign-upload
GET    /api/files/:fileId/download
```

**Rules**
- Bucket is private.
- Downloads are via signed URL.
- Audit log should record downloads of sensitive PDFs.

---

### 3.10 Audit
```txt
GET    /api/schools/:schoolId/audit
```

---

## 4. Zod Schemas (Checklist)

> Create Zod schemas in `packages/shared/schemas/`.

### 4.1 Required Schemas
- `SchoolCreateSchema`, `SchoolUpdateSchema`
- `UserCreateSchema`, `UserUpdateSchema`, `AssignRoleSchema`
- `EnquiryCreateSchema`, `EnquiryUpdateSchema`
- `ApplicationCreateSchema`, `ApplicationUpdateSchema`
- `StudentCreateSchema`, `StudentUpdateSchema`
- `ParentCreateSchema`, `ParentUpdateSchema`, `InviteParentSchema`
- `GuardianLinkSchema`
- `AcademicYearSchema`, `ClassSchema`, `EnrollmentSchema`
- `FeePlanSchema`, `InvoiceCreateSchema`, `InvoiceItemSchema`, `PaymentSchema`
- `ConversationCreateSchema`, `MessageCreateSchema`, `AnnouncementSchema`
- `AttendanceSessionSchema`, `AttendanceEntrySchema`

---

## 5. Database Tables (Checklist)

### 5.1 Tenant & Profiles
- `schools`
- `user_profiles`

### 5.2 RBAC
- `roles`
- `permissions`
- `role_permissions`
- `user_roles`

### 5.3 People
- `staff`
- `parents`
- `students`
- `student_guardians`

### 5.4 Academics
- `academic_years`
- `classes`
- `class_teachers`
- `enrollments`

### 5.5 Admissions
- `enquiries`
- `applications`
- `application_documents`
- `offers`

### 5.6 Billing
- `fee_plans`
- `invoices`
- `invoice_items`
- `payments`
- `receipts`

### 5.7 Messaging
- `conversations`
- `conversation_members`
- `messages`
- `announcements`

### 5.8 Attendance
- `attendance_sessions`
- `attendance_entries`

### 5.9 Audit
- `audit_log`

---

## 6. RLS / Authorization Policy Checklist

> Prefer **RLS for reads**, and enforce **RBAC/ABAC in the BFF** for writes.
> For critical tables, do both.

### 6.1 Global Rules
- Every table has `school_id` unless truly global.
- A user must be a member of a school (`user_roles`) to read tenant data.

### 6.2 Table-specific Rules (minimum)

**Students**
- Read: school members OR linked parent via `student_guardians`.
- Write: school_admin or registrar (create/update); teacher can update limited fields only if required.

**Parents**
- Read: school_admin/staff with permission; parent can read own record.
- Write: school_admin.

**Enrollments**
- Read: school members; parent read if linked to the student.
- Write: school_admin/registrar.

**Invoices/Payments/Receipts**
- Read: accountant/school_admin; parent if invoice.parent_id maps to their parent record.
- Write: accountant/school_admin.

**Messages**
- Read/Write: only `conversation_members`.

**Announcements**
- Read: anyone in school; parents filtered by audience targeting.
- Write: content_manager/school_admin.

**Attendance**
- Teacher: write sessions/entries for assigned class.
- Parent: read for linked students.

**Audit log**
- Read: school_admin (and maybe super_admin).
- Write: server only.

---

## 7. Eventing & Audit (Required)

### 7.1 Audit Events (minimum set)
Record these to `audit_log`:
- `user.create`, `user.update`, `user.role.assign`, `user.role.remove`
- `parent.invite.send`, `parent.invite.accept`
- `student.create`, `student.update`, `guardian.link`, `guardian.unlink`
- `enquiry.create`, `enquiry.update`, `application.create`, `offer.create`
- `invoice.create`, `invoice.issue`, `invoice.pdf.generate`
- `payment.record`, `receipt.pdf.generate`
- `message.send`, `announcement.create`
- `attendance.session.create`, `attendance.entry.update`
- `file.download` (for sensitive PDFs)

### 7.2 Audit Payload
```json
{
  "school_id": "...",
  "actor_user_id": "...",
  "action": "invoice.create",
  "entity": "invoice",
  "entity_id": "...",
  "metadata": {
    "source": "portal",
    "ip": "...",
    "user_agent": "..."
  }
}
```

---

## 8. Background Jobs (Optional but recommended)

### 8.1 Job Types
- Send email invites / notifications
- Generate PDFs (invoice/receipt/contract)
- Nightly invoice scheduling (later)

### 8.2 Free-first Options
- Start with **on-demand** generation in API routes.
- Later add a queue (e.g., Upstash Redis / BullMQ) when needed.

---

## 9. PDF Templates (Contract)

### 9.1 Templates
- `invoice.html` → renders invoice details
- `receipt.html` → renders payment receipt
- `contract.html` → renders offer/contract

### 9.2 Minimum Fields for Invoice PDF
- School name/address
- Parent name
- Student name (optional)
- Invoice number
- Issue date, due date
- Line items + totals
- Payment instructions (bank details / link)

---

## 10. Portal Navigation Contract

### 10.1 Role → Navigation
Implement a single `navConfig` map:
- Admin: dashboard, users, academics, admissions, billing, reports, audit
- Registrar: admissions
- Teacher: classes, attendance, messages, homework
- Accountant: invoices, payments, reports
- Parent: children, enrollment, invoices, receipts, messages, attendance
- Student (optional): homework, announcements

### 10.2 UI Guard
- Hide nav items if missing permission
- Block route access if missing permission

---

## 11. Testing Strategy (MVP)

### 11.1 Minimum Tests
- Auth required for portal routes
- RBAC route guard test (forbidden access)
- ABAC data test:
  - parent cannot access other students
- PDF endpoints produce a file path
- Messaging membership rule

### 11.2 Suggested Tooling
- Unit: Vitest
- Integration: Playwright (also used for PDF rendering if chosen)

---

## 12. Seed Data (Dev-only)

### 12.1 Seed Entities
- 1 school
- Roles: super_admin, school_admin, registrar, teacher, accountant, parent
- 1 admin user with `school_admin`
- 1 teacher user
- 1 parent user + 1 student linked
- 1 class, 1 enrollment
- 1 sample invoice + PDF path placeholder

---

## 13. Implementation Order (Copilot-friendly)

1) Auth + session + portal shell
2) Schools + roles + user_roles + route guards
3) Admin: create staff/parent + invite acceptance
4) SIS: students + guardians + parent dashboard
5) Admissions: enquiry form + registrar pipeline
6) Billing: invoices + PDF + manual payment + receipt
7) Messaging: conversations + messages + announcements
8) Attendance: sessions + entries + parent summary

---

## 14. Done Criteria (Per Feature)
A feature is considered done only if:
- UI + API implemented
- Zod validation exists
- Authorization implemented (RBAC + ABAC)
- Audit event recorded
- Empty/loading/error states handled
- Basic tests added
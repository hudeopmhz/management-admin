# Kids School Management Platform — Base Requirements (Blueprint)

> **Purpose**: This document is the **single source of truth** for the base requirements of a **web-based Kids School Management Platform**.
> Use this as a reference for implementation with GitHub Copilot / VS Code.
>
> **Product Components**
> 1) **Public Website** (marketing + enquiry)
> 2) **Role-based Portal** (Admin / Staff / Parent / Student)
>
> **Guiding Principles**
> - Build **MVP first**, then iterate.
> - Prefer **free / free-tier / free-trial** services.
> - Implement **security and tenant isolation early** (RBAC + ABAC + audit).

---

## 1. Goals

### 1.1 Primary Goals
- Provide a complete **school management experience** with separate public and portal experiences.
- Support multiple roles: **Admin**, **Staff**, **Customer** (Parent/Student).
- Enable key flows:
  - Enquiry → Admissions → Offer/Contract → Enrollment
  - Enrollment → Billing (Invoices/Receipts PDFs) → Payments (manual first)
  - Messaging (Teacher/Admin ↔ Parent)
  - Attendance (Teacher roll call → Parent summary)

### 1.2 Learning Goals
- Learn modern full-stack web app patterns:
  - Multi-tenant architecture
  - Role-based navigation and authorization
  - Row Level Security (RLS) (if using Supabase)
  - File storage + signed downloads
  - PDF generation
  - Audit logging

### 1.3 Non-Goals (for MVP)
- Native mobile apps
- Payroll, complex HR, full timetable optimization
- Full LMS features (grading, quizzes) beyond basic homework/resources
- Complex accounting integrations (Xero/MYOB) (can be added later)

---

## 2. Target Users & Roles

### 2.1 Role Groups
**Admin**
- Super Admin (platform-level)
- School Administrator (tenant admin)
- Registrar / Admissions Officer

**Staff**
- Content Manager
- Teacher
- Accountant
- Driver
- Cleaner
- Librarian

**Customer**
- Parent
- Student

### 2.2 RBAC + ABAC (Required)
- **RBAC** controls which actions are allowed (e.g., `invoice.create`).
- **ABAC** controls which records are accessible (e.g., parent sees only linked students).

**Core ABAC rules**
- Parent can only access:
  - students linked via `StudentGuardian`
  - invoices tied to the parent or linked students
  - conversations where parent is a member
- Teacher can only access:
  - classes assigned to the teacher
  - students enrolled in those classes
- Accountant can access:
  - billing objects in the school (tenant)
- School Admin can access:
  - all tenant records

---

## 3. Product Areas (Apps)

### 3.1 Public Website
**Pages**
- Home, About, Programs, Fees (overview), Admissions, Contact
- Enquiry Form
- News/Announcements (optional)
- Terms/Privacy

**Key Features**
- Submit enquiry (lead capture)
- Basic SEO and performance

### 3.2 Portal Website (Single app with role-based nav)
**Common**
- Login / Logout
- Invite Acceptance (for parents/staff)
- Dashboard (role-specific widgets)
- Profile & Security
- Notification Center
- Download Center (contracts/invoices/receipts)

**Admin areas**
- School Settings
- User Management (staff/parents)
- Academic Setup (years/classes)
- Admissions pipeline
- Billing management
- Reports
- Audit Log

**Staff areas**
- Teacher: classes, roster, attendance, homework/resources, messages
- Accountant: fee plans, invoices, payments, receipts, finance reports
- Content: announcements, public content (optional)
- Ops: transport/library/tasks (later)

**Parent areas**
- My Profile
- My Children (linked students)
- Enrollment details
- Contracts (PDF)
- Invoices & Receipts (PDF)
- Messages
- Attendance summary
- Announcements

**Student areas (optional)**
- Timetable
- Homework/resources
- Announcements

---

## 4. Core Modules & Requirements

### 4.1 Identity & Access (IAM)
**MVP Requirements**
- Authentication (email/password; magic link optional)
- Role assignment per school (tenant scope)
- Authorization guards for API and UI
- Audit log events for sensitive actions (create/update/delete)

**Acceptance Criteria**
- A user cannot access pages/API outside allowed roles.
- A parent cannot view any data for students not linked to that parent.

---

### 4.2 Tenant / School Setup
**MVP Requirements**
- School creation (super admin)
- School settings (timezone, invoice template settings)
- Academic year setup

**Acceptance Criteria**
- Data is isolated by `school_id` in all tables.

---

### 4.3 Admissions
**MVP Requirements**
- Enquiry form creates Enquiry record
- Registrar can:
  - view enquiries
  - update status (New → Contacted → Applied → Offered → Accepted → Closed)
  - convert enquiry to application
  - upload application documents
  - generate offer and contract PDF
  - convert accepted offer to enrollment draft

**Acceptance Criteria**
- Enquiry submitted via Public Website appears in Registrar queue.
- Contract PDF can be downloaded by authorized users.

---

### 4.4 SIS (Student Information System)
**MVP Requirements**
- Create students
- Create parents (by email)
- Link parent ↔ student (guardian relationship)
- Academic setup: years, classes
- Enrollment: student → class
- Teacher assignment to class

**Acceptance Criteria**
- Parents see only linked students.
- Teachers see only assigned classes and students.

---

### 4.5 Billing
**MVP Requirements**
- Fee Plans (weekly/monthly/term)
- Create invoices (manual generation in MVP)
- Generate invoice PDF
- Record payment (manual methods: cash/bank transfer)
- Generate receipt PDF
- Parent can download invoices/receipts

**Nice-to-have (Later)**
- Stripe integration + webhooks

**Acceptance Criteria**
- Parent can view and download own invoices.
- Invoice status updates when payment recorded.

---

### 4.6 Messaging & Announcements
**MVP Requirements**
- 1:1 or group conversations
- Members-only access
- Messaging with attachments
- Announcements with audience targeting:
  - school-wide
  - class-specific
  - role-based

**Acceptance Criteria**
- Only conversation members can read/write messages.

---

### 4.7 Attendance
**MVP Requirements**
- Teacher can create attendance session per class per date
- Mark each student: present/absent/late (optional reason)
- Parent can view attendance summary per student

**Acceptance Criteria**
- One attendance session per class per date.

---

## 5. Key User Flows (Mermaid)

### 5.1 System Context
```mermaid
flowchart TB
  Public[Public Website] --> API[API/BFF]
  Portal[Portal Web App] --> Auth[Auth/Identity]
  Portal --> API
  Auth --> API
  API --> DB[(Postgres + RLS)]
  API --> Storage[(File Storage)]
  API --> PDF[PDF Generation]
  API --> Notify[Email/SMS Notifications]
```

### 5.2 Admissions → Enrollment → Billing
```mermaid
flowchart LR
  Enq[Enquiry] --> App[Application]
  App --> Offer[Offer + Contract PDF]
  Offer --> Invite[Parent Invited]
  Invite --> Student[Student Profile + Enrollment]
  Student --> Inv[Invoice Generated]
  Inv --> Pay[Payment Recorded]
  Pay --> Receipt[Receipt PDF]
```

### 5.3 Parent Invite & First Login
```mermaid
sequenceDiagram
  participant Admin as School Admin
  participant Portal as Portal UI
  participant API as API/BFF
  participant DB as Database
  participant Email as Email Provider
  participant Parent as Parent
  participant Auth as Auth

  Admin->>Portal: Create Parent + Link Student
  Portal->>API: POST /parents (email)
  API->>DB: Insert parent + invite token
  API->>Email: Send invite link
  Parent->>Email: Open invite email
  Parent->>Auth: Set password / login
  Auth->>API: Authenticated session
  API->>DB: Enforce RLS/ABAC (linked students only)
```

---

## 6. Data Model (Minimum Entities)

### 6.1 Tenant
- School

### 6.2 Identity
- User (auth)
- UserProfile
- Role
- Permission
- UserRole (school scoped)

### 6.3 People
- Parent
- Student
- Staff
- StudentGuardian (link parent ↔ student)

### 6.4 Academics
- AcademicYear
- Class
- ClassTeacher (teacher ↔ class)
- Enrollment

### 6.5 Admissions
- Enquiry
- Application
- ApplicationDocument
- Offer (Contract file)

### 6.6 Billing
- FeePlan
- Invoice
- InvoiceItem
- Payment
- Receipt

### 6.7 Comms
- Conversation
- ConversationMember
- Message
- Announcement

### 6.8 Attendance
- AttendanceSession
- AttendanceEntry

### 6.9 Audit
- AuditLog

---

## 7. Non-Functional Requirements (NFR)

### 7.1 Security
- Tenant isolation by `school_id` for all data tables
- Enforce ABAC links (guardian/class membership)
- Audit logging for sensitive operations
- Signed URLs for file downloads (no public direct access)

### 7.2 Reliability
- Graceful error handling
- Retries for background jobs (optional)

### 7.3 Performance
- Paginate lists (students, invoices, messages)
- Use caching for read-heavy pages (optional)

### 7.4 Privacy
- Parents can never access other families' data
- File access is restricted and logged

---

## 8. Free-First Services (Suggested)

### 8.1 Hosting
- Frontend: Vercel (free tier)
- Backend services: Supabase (free tier)

### 8.2 Email
- Start: Supabase Auth emails
- Later: Resend/SendGrid/Mailgun (free tiers often available)

### 8.3 Payments
- MVP: manual payment recording
- Later: Stripe (test mode is free)

### 8.4 Observability
- Start: database audit_log + server logs
- Later: Sentry (free tier often available)

---

## 9. Implementation Plan (Phased)

### Phase 0 — Foundation
- Setup repos/apps
- Auth + sessions
- School + RBAC tables
- Role-based navigation
- Audit log skeleton

### Phase 1 — User Provisioning
- Staff CRUD + role assignment
- Parent CRUD + invite
- Guardian linking UI

### Phase 2 — Admissions
- Public enquiry form
- Registrar pipeline
- Application docs upload
- Offer + Contract PDF

### Phase 3 — SIS
- Students + academic years + classes
- Enrollments + class-teacher mapping
- Parent portal: my children

### Phase 4 — Billing
- Fee plans
- Invoices + PDF
- Manual payments + receipts

### Phase 5 — Messaging
- Conversations + members
- Messages + attachments
- Announcements

### Phase 6 — Attendance
- Sessions + entries
- Parent summary

---

## 10. Definition of Done (Global)
- Feature has:
  - UI + API
  - Validation
  - Authorization (RBAC + ABAC)
  - Audit log entry (create/update/delete)
  - Basic tests (at least happy path)
  - Error states and empty states

---

## 11. Glossary
- **Tenant**: a school boundary (`school_id`).
- **RBAC**: Role Based Access Control.
- **ABAC**: Attribute Based Access Control.
- **RLS**: Row Level Security in Postgres.
- **BFF**: Backend for Frontend.

---

## 12. Open Decisions (Fill later)
- [ ] One portal app vs separate portal apps
- [ ] Student login in MVP or later
- [ ] Online payments in MVP or later
- [ ] CMS needs for public site
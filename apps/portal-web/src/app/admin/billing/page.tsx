import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { BillingManager } from "@/components/billing/billing-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminBillingPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  const canManageBilling =
    me.roles.includes("school_admin") || me.roles.includes("super_admin") || me.roles.includes("accountant");

  if (!me.activeSchool || !canManageBilling) {
    redirect("/403");
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: feePlans }, { data: feeStructures }, { data: invoices }, { data: invoiceItems }, { data: payments }, { data: receipts }, { data: parents }, { data: students }] = await Promise.all([
    supabase
      .from("fee_plans")
      .select("id, name, billing_cycle, amount, currency, is_active")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("student_fee_structures")
      .select("id, student_id, fee_plan_id, start_date, end_date, billing_day, auto_generate, notes")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("id, invoice_number, parent_id, student_id, fee_plan_id, issue_date, due_date, status, subtotal, total, amount_paid, balance_due, notes")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoice_items")
      .select("id, invoice_id, description, quantity, unit_price, line_total")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("payments")
      .select("id, invoice_id, amount, payment_method, payment_date, status")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("receipts")
      .select("id, payment_id, receipt_number, issued_at")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("parents")
      .select("id, full_name, email")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("students")
      .select("id, first_name, last_name")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false })
  ]);

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Billing</h1>
      <p style={{ color: "#4e6280" }}>Create fee plans, issue invoices, and record manual payments.</p>
      <BillingManager
        schoolId={me.activeSchool.id}
        initialFeePlans={feePlans ?? []}
        initialFeeStructures={feeStructures ?? []}
        initialInvoices={invoices ?? []}
        initialInvoiceItems={invoiceItems ?? []}
        initialPayments={payments ?? []}
        initialReceipts={receipts ?? []}
        parents={parents ?? []}
        students={students ?? []}
      />
    </PortalShell>
  );
}

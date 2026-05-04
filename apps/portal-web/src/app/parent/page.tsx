import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { ParentBillingManager } from "@/components/parent/parent-billing-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ParentPlaceholderPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  if (!me.activeSchool || !me.roles.includes("parent")) {
    redirect("/403");
  }

  const supabase = await createSupabaseServerClient();
  const { data: parentRows } = await supabase
    .from("parents")
    .select("id")
    .eq("school_id", me.activeSchool.id)
    .eq("user_id", me.user.id);

  const parentIds = (parentRows ?? []).map((row) => row.id);

  const { data: guardianRows } = await supabase
    .from("student_guardians")
    .select("student_id")
    .eq("school_id", me.activeSchool.id)
    .in("parent_id", parentIds.length > 0 ? parentIds : ["00000000-0000-0000-0000-000000000000"]);

  const studentIds = Array.from(new Set((guardianRows ?? []).map((row) => row.student_id)));

  let invoicesQuery = supabase
    .from("invoices")
    .select("id, invoice_number, issue_date, due_date, status, subtotal, total, amount_paid, balance_due, parent_id, student_id")
    .eq("school_id", me.activeSchool.id)
    .order("created_at", { ascending: false });

  if (parentIds.length > 0 && studentIds.length > 0) {
    invoicesQuery = invoicesQuery.or(`parent_id.in.(${parentIds.join(",")}),student_id.in.(${studentIds.join(",")})`);
  } else if (parentIds.length > 0) {
    invoicesQuery = invoicesQuery.in("parent_id", parentIds);
  } else if (studentIds.length > 0) {
    invoicesQuery = invoicesQuery.in("student_id", studentIds);
  } else {
    invoicesQuery = invoicesQuery.eq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { data: invoices } = await invoicesQuery;
  const invoiceIds = (invoices ?? []).map((row) => row.id);

  const { data: payments } = await supabase
    .from("payments")
    .select("id, invoice_id, amount, payment_method, payment_date, status")
    .eq("school_id", me.activeSchool.id)
    .in("invoice_id", invoiceIds.length > 0 ? invoiceIds : ["00000000-0000-0000-0000-000000000000"])
    .order("created_at", { ascending: false });

  const paymentIds = (payments ?? []).map((row) => row.id);

  const { data: receipts } = await supabase
    .from("receipts")
    .select("id, payment_id, receipt_number")
    .eq("school_id", me.activeSchool.id)
    .in("payment_id", paymentIds.length > 0 ? paymentIds : ["00000000-0000-0000-0000-000000000000"])
    .order("created_at", { ascending: false });

  const { data: invoiceItems } = await supabase
    .from("invoice_items")
    .select("id, invoice_id, description, quantity, unit_price, line_total")
    .eq("school_id", me.activeSchool.id)
    .in("invoice_id", invoiceIds.length > 0 ? invoiceIds : ["00000000-0000-0000-0000-000000000000"])
    .order("created_at", { ascending: false });

  const { data: students } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .eq("school_id", me.activeSchool.id)
    .in("id", studentIds.length > 0 ? studentIds : ["00000000-0000-0000-0000-000000000000"]);

  const studentNameById = new Map((students ?? []).map((row) => [row.id, `${row.first_name} ${row.last_name}`]));
  const receiptByPaymentId = new Map((receipts ?? []).map((row) => [row.payment_id, row.receipt_number]));

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Parent Billing</h1>
      <p style={{ color: "#4e6280" }}>View invoices and payments for your linked children.</p>

      <ParentBillingManager
        schoolId={me.activeSchool.id}
        invoices={invoices ?? []}
        payments={payments ?? []}
        invoiceItems={invoiceItems ?? []}
        studentNameById={Object.fromEntries(studentNameById.entries())}
        receiptByPaymentId={Object.fromEntries(receiptByPaymentId.entries())}
      />
    </PortalShell>
  );
}

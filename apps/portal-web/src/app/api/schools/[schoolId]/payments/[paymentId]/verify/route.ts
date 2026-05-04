import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ schoolId: string; paymentId: string }> }
) {
  const { schoolId, paymentId } = await params;

  let me;
  try {
    ({ me } = await requireBillingManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const status = String(payload?.status ?? "confirmed").trim().toLowerCase();

  if (!["confirmed", "failed", "refunded"].includes(status)) {
    return apiError("VALIDATION_ERROR", "status must be confirmed, failed, or refunded.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data: payment, error: paymentError } = await supabase
    .from("payments")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", paymentId)
    .eq("school_id", schoolId)
    .select("id, school_id, invoice_id, amount, payment_method, payment_date, status, reference, created_at")
    .single();

  if (paymentError) {
    return apiError("INTERNAL_ERROR", paymentError.message, 500);
  }

  let receipt: { id: string; receipt_number: string; payment_id: string } | null = null;
  if (status === "confirmed") {
    const receiptNumber = `RCPT-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${payment.id.replace(/-/g, "").slice(-6).toUpperCase()}`;

    const { data: receiptData, error: receiptError } = await supabase
      .from("receipts")
      .upsert(
        {
          school_id: schoolId,
          payment_id: payment.id,
          receipt_number: receiptNumber,
          issued_at: new Date().toISOString()
        },
        { onConflict: "payment_id" }
      )
      .select("id, receipt_number, payment_id")
      .single();

    if (receiptError) {
      return apiError("INTERNAL_ERROR", receiptError.message, 500);
    }

    receipt = receiptData;
  }

  const { data: updatedInvoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id, status, total, amount_paid, balance_due")
    .eq("id", payment.invoice_id)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (invoiceError) {
    return apiError("INTERNAL_ERROR", invoiceError.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "payment.verify",
    entity: "payment",
    entityId: payment.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      status,
      invoiceId: payment.invoice_id
    }
  });

  return NextResponse.json({ data: payment, meta: { invoice: updatedInvoice, receipt } });
}

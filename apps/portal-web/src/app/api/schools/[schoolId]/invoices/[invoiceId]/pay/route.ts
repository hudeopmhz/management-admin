import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireParentMember } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ schoolId: string; invoiceId: string }> }
) {
  const { schoolId, invoiceId } = await params;

  let me;
  try {
    ({ me } = await requireParentMember(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const amount = Number(payload?.amount ?? 0);
  const paymentMethod = String(payload?.paymentMethod ?? "bank_transfer").trim().toLowerCase();
  const paymentDate = String(payload?.paymentDate ?? "").trim() || new Date().toISOString().slice(0, 10);
  const reference = String(payload?.reference ?? "").trim();

  if (Number.isNaN(amount) || amount <= 0) {
    return apiError("VALIDATION_ERROR", "amount must be greater than 0.", 400);
  }

  const supabase = await createSupabaseServerClient();

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id, school_id, status, total, amount_paid, balance_due")
    .eq("id", invoiceId)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (invoiceError) {
    return apiError("INTERNAL_ERROR", invoiceError.message, 500);
  }

  if (!invoice) {
    return apiError("NOT_FOUND", "Invoice not found.", 404);
  }

  const { data, error } = await supabase
    .from("payments")
    .insert({
      school_id: schoolId,
      invoice_id: invoiceId,
      amount,
      payment_method: paymentMethod,
      payment_date: paymentDate,
      status: "recorded",
      reference: reference || null
    })
    .select("id, school_id, invoice_id, amount, payment_method, payment_date, status, reference, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "payment.submit",
    entity: "payment",
    entityId: data.id,
    metadata: {
      source: "parent_portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      invoiceId,
      amount,
      paymentMethod
    }
  });

  const { data: refreshedInvoice } = await supabase
    .from("invoices")
    .select("id, status, total, amount_paid, balance_due")
    .eq("id", invoiceId)
    .eq("school_id", schoolId)
    .maybeSingle();

  return NextResponse.json({ data, meta: { invoice: refreshedInvoice } }, { status: 201 });
}

import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ schoolId: string; invoiceId: string }> }
) {
  const { schoolId, invoiceId } = await params;

  try {
    await requireBillingManager(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("invoice_items")
    .select("id, school_id, invoice_id, description, quantity, unit_price, line_total, created_at")
    .eq("school_id", schoolId)
    .eq("invoice_id", invoiceId)
    .order("created_at", { ascending: false });

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  return NextResponse.json({ data: data ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ schoolId: string; invoiceId: string }> }
) {
  const { schoolId, invoiceId } = await params;

  let me;
  try {
    ({ me } = await requireBillingManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const description = String(payload?.description ?? "").trim();
  const quantity = Number(payload?.quantity ?? 1);
  const unitPrice = Number(payload?.unitPrice ?? 0);

  if (!description || Number.isNaN(quantity) || Number.isNaN(unitPrice) || quantity <= 0 || unitPrice < 0) {
    return apiError("VALIDATION_ERROR", "description, quantity (>0) and unitPrice (>=0) are required.", 400);
  }

  const supabase = await createSupabaseServerClient();

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id")
    .eq("id", invoiceId)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (invoiceError) {
    return apiError("INTERNAL_ERROR", invoiceError.message, 500);
  }

  if (!invoice) {
    return apiError("NOT_FOUND", "Invoice not found for this school.", 404);
  }

  const { data, error } = await supabase
    .from("invoice_items")
    .insert({
      school_id: schoolId,
      invoice_id: invoiceId,
      description,
      quantity,
      unit_price: unitPrice
    })
    .select("id, school_id, invoice_id, description, quantity, unit_price, line_total, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  const { data: updatedInvoice, error: updatedInvoiceError } = await supabase
    .from("invoices")
    .select("id, status, subtotal, total, amount_paid, balance_due")
    .eq("id", invoiceId)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (updatedInvoiceError) {
    return apiError("INTERNAL_ERROR", updatedInvoiceError.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "invoice_item.create",
    entity: "invoice_item",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      invoiceId,
      quantity,
      unitPrice
    }
  });

  return NextResponse.json({ data, meta: { invoice: updatedInvoice } }, { status: 201 });
}

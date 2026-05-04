import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ schoolId: string; invoiceId: string; itemId: string }> }
) {
  const { schoolId, invoiceId, itemId } = await params;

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
  const { data, error } = await supabase
    .from("invoice_items")
    .update({ description, quantity, unit_price: unitPrice })
    .eq("id", itemId)
    .eq("invoice_id", invoiceId)
    .eq("school_id", schoolId)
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
    action: "invoice_item.update",
    entity: "invoice_item",
    entityId: itemId,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      invoiceId
    }
  });

  return NextResponse.json({ data, meta: { invoice: updatedInvoice } });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ schoolId: string; invoiceId: string; itemId: string }> }
) {
  const { schoolId, invoiceId, itemId } = await params;

  let me;
  try {
    ({ me } = await requireBillingManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("invoice_items")
    .delete()
    .eq("id", itemId)
    .eq("invoice_id", invoiceId)
    .eq("school_id", schoolId);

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
    action: "invoice_item.delete",
    entity: "invoice_item",
    entityId: itemId,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      invoiceId
    }
  });

  return NextResponse.json({ data: { id: itemId }, meta: { invoice: updatedInvoice } });
}

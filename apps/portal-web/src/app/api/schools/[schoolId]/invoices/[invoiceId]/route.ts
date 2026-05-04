import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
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
  const dueDate = String(payload?.dueDate ?? "").trim();
  const issueDate = String(payload?.issueDate ?? "").trim();
  const status = String(payload?.status ?? "").trim().toLowerCase();
  const notes = String(payload?.notes ?? "").trim();

  const allowedStatuses = ["draft", "issued", "partial", "paid", "overdue", "void"];
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (dueDate) {
    updates.due_date = dueDate;
  }

  if (issueDate) {
    updates.issue_date = issueDate;
  }

  if (status) {
    if (!allowedStatuses.includes(status)) {
      return apiError("VALIDATION_ERROR", "Invalid invoice status.", 400);
    }
    updates.status = status;
  }

  updates.notes = notes || null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("invoices")
    .update(updates)
    .eq("id", invoiceId)
    .eq("school_id", schoolId)
    .select("id, school_id, invoice_number, parent_id, student_id, fee_plan_id, issue_date, due_date, status, subtotal, total, amount_paid, balance_due, notes, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "invoice.update",
    entity: "invoice",
    entityId: invoiceId,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      status: updates.status ?? null
    }
  });

  return NextResponse.json({ data });
}

export async function DELETE(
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

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", invoiceId)
    .eq("school_id", schoolId);

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "invoice.delete",
    entity: "invoice",
    entityId: invoiceId,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id
    }
  });

  return NextResponse.json({ data: { id: invoiceId } });
}

import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  try {
    await requireBillingManager(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("invoices")
    .select("id, school_id, invoice_number, parent_id, student_id, fee_plan_id, issue_date, due_date, status, subtotal, total, amount_paid, balance_due, notes, created_at")
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false });

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  let me;
  try {
    ({ me } = await requireBillingManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const feePlanId = String(payload?.feePlanId ?? "").trim();
  const parentId = String(payload?.parentId ?? "").trim();
  const studentId = String(payload?.studentId ?? "").trim();
  const issueDate = String(payload?.issueDate ?? "").trim() || new Date().toISOString().slice(0, 10);
  const dueDate = String(payload?.dueDate ?? "").trim() || null;
  const status = String(payload?.status ?? "issued").trim().toLowerCase();
  const notes = String(payload?.notes ?? "").trim();

  if (!parentId && !studentId) {
    return apiError("VALIDATION_ERROR", "At least one of parentId or studentId is required.", 400);
  }

  const supabase = await createSupabaseServerClient();

  let total = 0;
  if (feePlanId) {
    const { data: feePlan, error: feePlanError } = await supabase
      .from("fee_plans")
      .select("id, amount")
      .eq("id", feePlanId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (feePlanError) {
      return apiError("INTERNAL_ERROR", feePlanError.message, 500);
    }

    if (!feePlan) {
      return apiError("NOT_FOUND", "Fee plan not found for this school.", 404);
    }

    total = Number(feePlan.amount ?? 0);
  }

  const normalizedStatus = ["draft", "issued", "paid", "overdue", "void"].includes(status) ? status : "issued";
  const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`;

  const { data, error } = await supabase
    .from("invoices")
    .insert({
      school_id: schoolId,
      fee_plan_id: feePlanId || null,
      parent_id: parentId || null,
      student_id: studentId || null,
      invoice_number: invoiceNumber,
      issue_date: issueDate,
      due_date: dueDate,
      status: normalizedStatus,
      subtotal: total,
      total,
      amount_paid: 0,
      balance_due: total,
      notes: notes || null
    })
    .select("id, school_id, invoice_number, parent_id, student_id, fee_plan_id, issue_date, due_date, status, subtotal, total, amount_paid, balance_due, notes, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "invoice.create",
    entity: "invoice",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      invoiceNumber,
      total
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

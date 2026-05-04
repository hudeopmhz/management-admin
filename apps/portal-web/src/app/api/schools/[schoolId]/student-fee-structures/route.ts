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
    .from("student_fee_structures")
    .select("id, school_id, student_id, fee_plan_id, start_date, end_date, billing_day, auto_generate, notes, created_at")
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
  const studentId = String(payload?.studentId ?? "").trim();
  const feePlanId = String(payload?.feePlanId ?? "").trim();
  const startDate = String(payload?.startDate ?? "").trim() || new Date().toISOString().slice(0, 10);
  const endDate = String(payload?.endDate ?? "").trim() || null;
  const billingDay = Number(payload?.billingDay ?? 1);
  const autoGenerate = payload?.autoGenerate !== false;
  const notes = String(payload?.notes ?? "").trim() || null;

  if (!studentId || !feePlanId) {
    return apiError("VALIDATION_ERROR", "studentId and feePlanId are required.", 400);
  }

  if (Number.isNaN(billingDay) || billingDay < 1 || billingDay > 28) {
    return apiError("VALIDATION_ERROR", "billingDay must be between 1 and 28.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("student_fee_structures")
    .insert({
      school_id: schoolId,
      student_id: studentId,
      fee_plan_id: feePlanId,
      start_date: startDate,
      end_date: endDate,
      billing_day: billingDay,
      auto_generate: autoGenerate,
      notes
    })
    .select("id, school_id, student_id, fee_plan_id, start_date, end_date, billing_day, auto_generate, notes, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "student_fee_structure.create",
    entity: "student_fee_structure",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      studentId,
      feePlanId,
      billingDay
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

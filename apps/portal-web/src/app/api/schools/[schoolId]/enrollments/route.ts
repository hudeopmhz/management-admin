import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireSisManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  try {
    await requireSisManager(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select("id, school_id, student_id, class_id, academic_year_id, status, start_date, end_date, created_at")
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
    ({ me } = await requireSisManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const studentId = String(payload?.studentId ?? "").trim();
  const classId = String(payload?.classId ?? "").trim();
  const academicYearId = String(payload?.academicYearId ?? "").trim();
  const status = String(payload?.status ?? "active").trim().toLowerCase();
  const startDate = String(payload?.startDate ?? "").trim();
  const endDate = String(payload?.endDate ?? "").trim();

  if (!studentId || !classId || !academicYearId) {
    return apiError("VALIDATION_ERROR", "studentId, classId and academicYearId are required.", 400);
  }

  const allowedStatuses = ["active", "paused", "ended"];
  const normalizedStatus = allowedStatuses.includes(status) ? status : "active";

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("enrollments")
    .insert({
      school_id: schoolId,
      student_id: studentId,
      class_id: classId,
      academic_year_id: academicYearId,
      status: normalizedStatus,
      start_date: startDate || null,
      end_date: endDate || null
    })
    .select("id, school_id, student_id, class_id, academic_year_id, status, start_date, end_date, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "enrollment.create",
    entity: "enrollment",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      studentId,
      classId
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

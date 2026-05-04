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
    .from("classes")
    .select("id, school_id, academic_year_id, name, level, capacity, created_at")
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
  const academicYearId = String(payload?.academicYearId ?? "").trim();
  const name = String(payload?.name ?? "").trim();
  const level = String(payload?.level ?? "").trim();
  const capacity = Number(payload?.capacity ?? 0);

  if (!academicYearId || !name) {
    return apiError("VALIDATION_ERROR", "academicYearId and name are required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("classes")
    .insert({
      school_id: schoolId,
      academic_year_id: academicYearId,
      name,
      level: level || null,
      capacity: Number.isFinite(capacity) && capacity > 0 ? capacity : null
    })
    .select("id, school_id, academic_year_id, name, level, capacity, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "class.create",
    entity: "class",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

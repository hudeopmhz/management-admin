import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireSisManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ schoolId: string; classId: string }> }) {
  const { schoolId, classId } = await params;

  let me;
  try {
    ({ me } = await requireSisManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const staffId = String(payload?.staffId ?? "").trim();

  if (!staffId) {
    return apiError("VALIDATION_ERROR", "staffId is required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("class_teachers")
    .insert({
      school_id: schoolId,
      class_id: classId,
      staff_id: staffId
    })
    .select("id, school_id, class_id, staff_id, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "class.teacher.assign",
    entity: "class_teacher",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      classId,
      staffId
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

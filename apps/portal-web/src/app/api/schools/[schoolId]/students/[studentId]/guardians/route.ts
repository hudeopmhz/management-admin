import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireSisManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ schoolId: string; studentId: string }> }) {
  const { schoolId, studentId } = await params;

  let me;
  try {
    ({ me } = await requireSisManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const parentId = String(payload?.parentId ?? "").trim();
  const relationship = String(payload?.relationship ?? "").trim();
  const isPrimary = Boolean(payload?.isPrimary ?? false);

  if (!parentId) {
    return apiError("VALIDATION_ERROR", "parentId is required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("student_guardians")
    .insert({
      school_id: schoolId,
      student_id: studentId,
      parent_id: parentId,
      relationship: relationship || null,
      is_primary: isPrimary
    })
    .select("id, school_id, student_id, parent_id, relationship, is_primary, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "guardian.link",
    entity: "student_guardian",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      studentId,
      parentId
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

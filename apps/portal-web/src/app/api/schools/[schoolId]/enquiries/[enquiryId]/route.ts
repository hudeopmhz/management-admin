import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmissionsManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedStatuses = ["new", "contacted", "applied", "closed"];

export async function PATCH(request: Request, { params }: { params: Promise<{ schoolId: string; enquiryId: string }> }) {
  const { schoolId, enquiryId } = await params;

  let me;
  try {
    ({ me } = await requireAdmissionsManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const status = String(payload?.status ?? "").trim().toLowerCase();
  const notes = String(payload?.notes ?? "").trim();

  const updatePayload: { status?: string; notes?: string | null } = {};

  if (status) {
    if (!allowedStatuses.includes(status)) {
      return apiError("VALIDATION_ERROR", "Invalid enquiry status.", 400);
    }
    updatePayload.status = status;
  }

  if (payload?.notes !== undefined) {
    updatePayload.notes = notes || null;
  }

  if (!Object.keys(updatePayload).length) {
    return apiError("VALIDATION_ERROR", "No valid fields provided for update.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("enquiries")
    .update(updatePayload)
    .eq("id", enquiryId)
    .eq("school_id", schoolId)
    .select("id, school_id, full_name, email, phone, message, status, notes, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "enquiry.update",
    entity: "enquiry",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id
    }
  });

  return NextResponse.json({ data });
}

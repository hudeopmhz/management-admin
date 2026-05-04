import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireSchoolAdmin } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function buildInviteToken() {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
}

export async function POST(request: Request, { params }: { params: Promise<{ schoolId: string; parentId: string }> }) {
  const { schoolId, parentId } = await params;
  let me;
  try {
    ({ me } = await requireSchoolAdmin(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data: parent, error: parentError } = await supabase
    .from("parents")
    .select("id, email, school_id")
    .eq("id", parentId)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (parentError) {
    return apiError("INTERNAL_ERROR", parentError.message, 500);
  }

  if (!parent) {
    return apiError("NOT_FOUND", "Parent not found.", 404);
  }

  const inviteToken = buildInviteToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: invite, error: inviteError } = await supabase
    .from("parent_invites")
    .insert({
      school_id: schoolId,
      parent_id: parent.id,
      email: parent.email,
      invite_token: inviteToken,
      expires_at: expiresAt,
      created_by: me.user.id,
      status: "pending"
    })
    .select("id, school_id, parent_id, email, status, expires_at, created_at")
    .single();

  if (inviteError) {
    return apiError("INTERNAL_ERROR", inviteError.message, 500);
  }

  await logAuditEvent({
    schoolId: schoolId,
    action: "parent.invite.send",
    entity: "parent_invite",
    entityId: invite.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      email: parent.email
    }
  });

  return NextResponse.json({
    data: {
      ...invite,
      inviteLink: `/invite/accept?token=${inviteToken}`
    }
  });
}

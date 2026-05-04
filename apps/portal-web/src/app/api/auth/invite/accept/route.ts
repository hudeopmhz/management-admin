import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { apiError } from "@/lib/api/responses";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const token = String(payload?.token ?? "").trim();

  if (!token) {
    return apiError("VALIDATION_ERROR", "token is required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return apiError("AUTH_REQUIRED", "Authentication is required.", 401);
  }

  const { data, error } = await supabase.rpc("accept_parent_invite", {
    p_invite_token: token,
    p_actor_user_id: user.id
  });

  if (error) {
    return apiError("VALIDATION_ERROR", error.message, 400);
  }

  const row = Array.isArray(data) ? data[0] : null;
  if (!row?.school_id) {
    return apiError("NOT_FOUND", "Invite token is invalid.", 404);
  }

  await logAuditEvent({
    schoolId: row.school_id,
    action: "parent.invite.accept",
    entity: "parent_invite",
    entityId: row.parent_id ?? null,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: user.id
    }
  });

  return NextResponse.json({
    data: {
      parentId: row.parent_id,
      schoolId: row.school_id
    }
  });
}

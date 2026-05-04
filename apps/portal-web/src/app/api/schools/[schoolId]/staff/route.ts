import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireSchoolAdmin } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type StaffInsert = {
  school_id: string;
  full_name: string;
  email: string;
  job_title: string | null;
};

export async function GET(_: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;
  try {
    await requireSchoolAdmin(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("staff")
    .select("id, school_id, full_name, email, job_title, is_active, created_at")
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
    ({ me } = await requireSchoolAdmin(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const fullName = String(payload?.fullName ?? "").trim();
  const email = String(payload?.email ?? "").trim().toLowerCase();
  const jobTitle = String(payload?.jobTitle ?? "").trim();

  if (!fullName || !email) {
    return apiError("VALIDATION_ERROR", "fullName and email are required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const insertPayload: StaffInsert = {
    school_id: schoolId,
    full_name: fullName,
    email,
    job_title: jobTitle || null
  };

  const { data, error } = await supabase
    .from("staff")
    .insert(insertPayload)
    .select("id, school_id, full_name, email, job_title, is_active, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId: schoolId,
    action: "staff.create",
    entity: "staff",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

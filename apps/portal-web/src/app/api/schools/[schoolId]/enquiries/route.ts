import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmissionsManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedStatuses = ["new", "contacted", "applied", "closed"];

export async function GET(_: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  try {
    await requireAdmissionsManager(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select("id, school_id, full_name, email, phone, message, status, notes, created_at")
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false });

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const payload = await request.json().catch(() => null);
  const fullName = String(payload?.fullName ?? "").trim();
  const email = String(payload?.email ?? "").trim().toLowerCase();
  const phone = String(payload?.phone ?? "").trim();
  const message = String(payload?.message ?? "").trim();

  if (!fullName || !email) {
    return apiError("VALIDATION_ERROR", "fullName and email are required.", 400);
  }

  const status = String(payload?.status ?? "new").trim().toLowerCase();
  const normalizedStatus = allowedStatuses.includes(status) ? status : "new";

  const { error } = await supabase
    .from("enquiries")
    .insert({
      school_id: schoolId,
      full_name: fullName,
      email,
      phone: phone || null,
      message: message || null,
      status: normalizedStatus,
      created_by: user?.id ?? null
    });

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  if (user?.id) {
    await logAuditEvent({
      schoolId,
      action: "enquiry.create",
      entity: "enquiry",
      entityId: null,
      metadata: {
        source: "portal",
        requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
        actorUserId: user.id
      }
    });
  }

  return NextResponse.json(
    {
      data: {
        submitted: true
      }
    },
    { status: 201 }
  );
}

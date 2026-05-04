import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmissionsManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedStatuses = ["draft", "submitted", "review", "offered", "accepted", "rejected"];

export async function GET(_: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  try {
    await requireAdmissionsManager(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("applications")
    .select("id, school_id, enquiry_id, applicant_name, applicant_email, status, notes, created_at")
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
    ({ me } = await requireAdmissionsManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const enquiryId = String(payload?.enquiryId ?? "").trim();
  let applicantName = String(payload?.applicantName ?? "").trim();
  let applicantEmail = String(payload?.applicantEmail ?? "").trim().toLowerCase();
  const notes = String(payload?.notes ?? "").trim();
  const status = String(payload?.status ?? "draft").trim().toLowerCase();

  const supabase = await createSupabaseServerClient();

  if (enquiryId) {
    const { data: enquiry, error: enquiryError } = await supabase
      .from("enquiries")
      .select("id, full_name, email")
      .eq("id", enquiryId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (enquiryError) {
      return apiError("INTERNAL_ERROR", enquiryError.message, 500);
    }

    if (!enquiry) {
      return apiError("NOT_FOUND", "Enquiry not found.", 404);
    }

    if (!applicantName) {
      applicantName = enquiry.full_name;
    }

    if (!applicantEmail) {
      applicantEmail = enquiry.email;
    }
  }

  if (!applicantName || !applicantEmail) {
    return apiError("VALIDATION_ERROR", "applicantName and applicantEmail are required.", 400);
  }

  const normalizedStatus = allowedStatuses.includes(status) ? status : "draft";

  const { data, error } = await supabase
    .from("applications")
    .insert({
      school_id: schoolId,
      enquiry_id: enquiryId || null,
      applicant_name: applicantName,
      applicant_email: applicantEmail,
      status: normalizedStatus,
      notes: notes || null,
      created_by: me.user.id
    })
    .select("id, school_id, enquiry_id, applicant_name, applicant_email, status, notes, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  if (enquiryId) {
    await supabase
      .from("enquiries")
      .update({ status: "applied" })
      .eq("id", enquiryId)
      .eq("school_id", schoolId);
  }

  await logAuditEvent({
    schoolId,
    action: "application.create",
    entity: "application",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      enquiryId: enquiryId || null
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

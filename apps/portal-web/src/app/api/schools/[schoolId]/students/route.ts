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
    .from("students")
    .select("id, school_id, first_name, last_name, preferred_name, date_of_birth, is_active, created_at")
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
  const firstName = String(payload?.firstName ?? "").trim();
  const lastName = String(payload?.lastName ?? "").trim();
  const preferredName = String(payload?.preferredName ?? "").trim();
  const dateOfBirth = String(payload?.dateOfBirth ?? "").trim();

  if (!firstName || !lastName) {
    return apiError("VALIDATION_ERROR", "firstName and lastName are required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("students")
    .insert({
      school_id: schoolId,
      first_name: firstName,
      last_name: lastName,
      preferred_name: preferredName || null,
      date_of_birth: dateOfBirth || null
    })
    .select("id, school_id, first_name, last_name, preferred_name, date_of_birth, is_active, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "student.create",
    entity: "student",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

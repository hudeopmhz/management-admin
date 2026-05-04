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
    .from("academic_years")
    .select("id, school_id, name, start_date, end_date, is_active, created_at")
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
  const name = String(payload?.name ?? "").trim();
  const startDate = String(payload?.startDate ?? "").trim();
  const endDate = String(payload?.endDate ?? "").trim();

  if (!name) {
    return apiError("VALIDATION_ERROR", "name is required.", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("academic_years")
    .insert({
      school_id: schoolId,
      name,
      start_date: startDate || null,
      end_date: endDate || null
    })
    .select("id, school_id, name, start_date, end_date, is_active, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "academic_year.create",
    entity: "academic_year",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  let me;
  try {
    ({ me } = await requireBillingManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const targetMonthRaw = String(payload?.targetMonth ?? "").trim();
  const targetMonth = targetMonthRaw || new Date().toISOString().slice(0, 10);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("generate_monthly_invoices_for_school", {
    p_school_id: schoolId,
    p_target_month: targetMonth
  });

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  const row = Array.isArray(data) ? data[0] : null;

  await logAuditEvent({
    schoolId,
    action: "billing.monthly.generate",
    entity: "invoice",
    entityId: null,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      targetMonth,
      createdCount: row?.created_count ?? 0,
      skippedCount: row?.skipped_count ?? 0
    }
  });

  return NextResponse.json({
    data: {
      targetMonth,
      createdCount: row?.created_count ?? 0,
      skippedCount: row?.skipped_count ?? 0
    }
  });
}

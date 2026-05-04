import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireBillingManager } from "@/lib/auth/guards";
import { mapGuardError, apiError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;

  try {
    await requireBillingManager(schoolId);
  } catch (error) {
    return mapGuardError(error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("fee_plans")
    .select("id, school_id, name, billing_cycle, amount, currency, is_active, created_at")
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
    ({ me } = await requireBillingManager(schoolId));
  } catch (error) {
    return mapGuardError(error);
  }

  const payload = await request.json().catch(() => null);
  const name = String(payload?.name ?? "").trim();
  const billingCycle = String(payload?.billingCycle ?? "").trim().toLowerCase();
  const amount = Number(payload?.amount ?? 0);
  const currency = String(payload?.currency ?? "USD").trim().toUpperCase();

  if (!name || !billingCycle || Number.isNaN(amount) || amount < 0) {
    return apiError("VALIDATION_ERROR", "name, billingCycle and non-negative amount are required.", 400);
  }

  const allowedCycles = ["weekly", "monthly", "term", "yearly", "custom"];
  const normalizedCycle = allowedCycles.includes(billingCycle) ? billingCycle : "monthly";

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("fee_plans")
    .insert({
      school_id: schoolId,
      name,
      billing_cycle: normalizedCycle,
      amount,
      currency
    })
    .select("id, school_id, name, billing_cycle, amount, currency, is_active, created_at")
    .single();

  if (error) {
    return apiError("INTERNAL_ERROR", error.message, 500);
  }

  await logAuditEvent({
    schoolId,
    action: "fee_plan.create",
    entity: "fee_plan",
    entityId: data.id,
    metadata: {
      source: "portal",
      requestId: request.headers.get("x-request-id") ?? crypto.randomUUID(),
      actorUserId: me.user.id,
      billingCycle: normalizedCycle,
      amount
    }
  });

  return NextResponse.json({ data }, { status: 201 });
}

import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function POST(request: Request) {
  const configuredSecret = process.env.BILLING_CRON_SECRET;
  const providedSecret = request.headers.get("x-cron-secret") ?? "";

  if (!configuredSecret || providedSecret !== configuredSecret) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Invalid cron secret." } }, { status: 403 });
  }

  const payload = await request.json().catch(() => null);
  const targetMonth = String(payload?.targetMonth ?? "").trim() || new Date().toISOString().slice(0, 10);

  const supabase = createSupabaseServiceClient();
  const { data: schools, error: schoolsError } = await supabase.from("schools").select("id");

  if (schoolsError) {
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: schoolsError.message } }, { status: 500 });
  }

  let totalCreated = 0;
  let totalSkipped = 0;

  for (const school of schools ?? []) {
    const { data, error } = await supabase.rpc("generate_monthly_invoices_for_school", {
      p_school_id: school.id,
      p_target_month: targetMonth
    });

    if (error) {
      return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: error.message } }, { status: 500 });
    }

    const row = Array.isArray(data) ? data[0] : null;
    totalCreated += Number(row?.created_count ?? 0);
    totalSkipped += Number(row?.skipped_count ?? 0);
  }

  return NextResponse.json({
    data: {
      targetMonth,
      schools: (schools ?? []).length,
      totalCreated,
      totalSkipped
    }
  });
}

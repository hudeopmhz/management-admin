import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { AcademicsManager } from "@/components/academics/academics-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminAcademicsPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  const canManageSis =
    me.roles.includes("school_admin") || me.roles.includes("super_admin") || me.roles.includes("registrar");

  if (!me.activeSchool || !canManageSis) {
    redirect("/403");
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: years }, { data: classes }, { data: staff }] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id, name, start_date, end_date")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("classes")
      .select("id, academic_year_id, name, level, capacity")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("staff")
      .select("id, full_name, email")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false })
  ]);

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Academics</h1>
      <p style={{ color: "#4e6280" }}>Manage academic years, classes, and teacher assignments.</p>
      <AcademicsManager schoolId={me.activeSchool.id} initialYears={years ?? []} initialClasses={classes ?? []} staff={staff ?? []} />
    </PortalShell>
  );
}

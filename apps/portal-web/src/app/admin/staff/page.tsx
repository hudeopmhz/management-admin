import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { StaffManager } from "@/components/admin/staff-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminStaffPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  if (!me.activeSchool || !me.roles.includes("school_admin")) {
    redirect("/403");
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("staff")
    .select("id, full_name, email, job_title, is_active, created_at")
    .eq("school_id", me.activeSchool.id)
    .order("created_at", { ascending: false });

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Staff Management</h1>
      <StaffManager schoolId={me.activeSchool.id} initialRows={data ?? []} />
    </PortalShell>
  );
}

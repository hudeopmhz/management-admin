import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { ParentsManager } from "@/components/admin/parents-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminParentsPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  if (!me.activeSchool || !me.roles.includes("school_admin")) {
    redirect("/403");
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("parents")
    .select("id, full_name, email, phone, is_active, created_at")
    .eq("school_id", me.activeSchool.id)
    .order("created_at", { ascending: false });

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Parent Management</h1>
      <ParentsManager schoolId={me.activeSchool.id} initialRows={data ?? []} />
    </PortalShell>
  );
}

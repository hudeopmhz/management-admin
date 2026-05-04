import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { EnquiryManager } from "@/components/admissions/enquiry-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function StaffAdmissionsEnquiriesPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  const canManageAdmissions =
    me.roles.includes("school_admin") || me.roles.includes("super_admin") || me.roles.includes("registrar");

  if (!me.activeSchool || !canManageAdmissions) {
    redirect("/403");
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: enquiries }, { data: applications }] = await Promise.all([
    supabase
      .from("enquiries")
      .select("id, full_name, email, phone, message, status, notes, created_at")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("applications")
      .select("id, enquiry_id, applicant_name, applicant_email, status, notes, created_at")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false })
  ]);

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Admissions Pipeline</h1>
      <p style={{ color: "#4e6280" }}>Manage enquiries and convert them into applications.</p>
      <EnquiryManager schoolId={me.activeSchool.id} initialEnquiries={enquiries ?? []} initialApplications={applications ?? []} />
    </PortalShell>
  );
}

import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { StudentsManager } from "@/components/sis/students-manager";
import { getAuthMe } from "@/lib/auth/me";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminStudentsPage() {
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
  const [{ data: students }, { data: parents }, { data: years }, { data: classes }, { data: enrollments }] = await Promise.all([
    supabase
      .from("students")
      .select("id, first_name, last_name, preferred_name, date_of_birth, is_active")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("parents")
      .select("id, full_name, email")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("academic_years")
      .select("id, name")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("classes")
      .select("id, name")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("enrollments")
      .select("id, student_id, class_id, academic_year_id, status")
      .eq("school_id", me.activeSchool.id)
      .order("created_at", { ascending: false })
  ]);

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Students</h1>
      <p style={{ color: "#4e6280" }}>Create students, link guardians, and manage enrollments.</p>
      <StudentsManager
        schoolId={me.activeSchool.id}
        initialStudents={students ?? []}
        parents={parents ?? []}
        years={years ?? []}
        classes={classes ?? []}
        initialEnrollments={enrollments ?? []}
      />
    </PortalShell>
  );
}

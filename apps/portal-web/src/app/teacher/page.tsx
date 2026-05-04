import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { getAuthMe } from "@/lib/auth/me";

export default async function TeacherPlaceholderPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Teacher Placeholder</h1>
      <p>Teacher modules will be added in later slices.</p>
    </PortalShell>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { getAuthMe } from "@/lib/auth/me";

export default async function AdminPlaceholderPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  if (!me.roles.includes("school_admin") && !me.roles.includes("super_admin")) {
    redirect("/403");
  }

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Admin User Management</h1>
      <p>Select a module to manage school users.</p>
      <div style={{ display: "grid", gap: 10, maxWidth: 360 }}>
        <Link
          href="/admin/staff"
          style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 10, padding: 12 }}
        >
          Manage Staff
        </Link>
        <Link
          href="/admin/parents"
          style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 10, padding: 12 }}
        >
          Manage Parents
        </Link>
        <Link
          href="/admin/students"
          style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 10, padding: 12 }}
        >
          Manage Students
        </Link>
        <Link
          href="/admin/academics"
          style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 10, padding: 12 }}
        >
          Manage Academics
        </Link>
        <Link
          href="/admin/billing"
          style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 10, padding: 12 }}
        >
          Manage Billing
        </Link>
      </div>
    </PortalShell>
  );
}

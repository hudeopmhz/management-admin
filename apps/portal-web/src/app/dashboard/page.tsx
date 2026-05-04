import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { getAuthMe } from "@/lib/auth/me";
import { logAuditEvent } from "@/lib/audit";

export default async function DashboardPage() {
  const me = await getAuthMe();

  if (!me) {
    redirect("/login");
  }

  const enableDashboardAudit = process.env.ENABLE_DASHBOARD_AUDIT === "1";

  if (enableDashboardAudit && me.activeSchool) {
    await logAuditEvent({
      schoolId: me.activeSchool.id,
      action: "dashboard.view",
      entity: "dashboard",
      entityId: null,
      metadata: { source: "portal" }
    });
  }

  return (
    <PortalShell userEmail={me.user.email} roles={me.roles}>
      <h1 style={{ marginTop: 0 }}>Dashboard</h1>
      <p style={{ color: "#415a77" }}>Welcome to the Slice 1 portal foundation.</p>
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: 16,
          maxWidth: 560,
          border: "1px solid #d5e0f0"
        }}
      >
        <p style={{ marginTop: 0 }}>
          Active school: <strong>{me.activeSchool?.name ?? "Not assigned"}</strong>
        </p>
        <p>Roles: {me.roles.length ? me.roles.join(", ") : "None"}</p>
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            style={{
              border: 0,
              borderRadius: 8,
              background: "#153a5f",
              color: "#fff",
              padding: "8px 12px",
              cursor: "pointer"
            }}
          >
            Logout
          </button>
        </form>
      </div>
    </PortalShell>
  );
}

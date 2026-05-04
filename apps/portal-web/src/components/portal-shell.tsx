import { ReactNode } from "react";
import { Sidebar } from "@/components/sidebar";

type PortalShellProps = {
  children: ReactNode;
  userEmail: string | null;
  roles: string[];
};

export function PortalShell({ children, userEmail, roles }: PortalShellProps) {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar userEmail={userEmail} roles={roles} />
      <main style={{ flex: 1, padding: 24 }}>{children}</main>
    </div>
  );
}

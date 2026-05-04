import Link from "next/link";
import { canAccessNavItem, navConfig } from "@/lib/auth/nav-config";

type SidebarProps = {
  userEmail: string | null;
  roles: string[];
};

export function Sidebar({ userEmail, roles }: SidebarProps) {
  const visibleItems = navConfig.filter((item) => canAccessNavItem(roles, item));

  return (
    <aside
      style={{
        width: 240,
        background: "#0f243d",
        color: "#edf4ff",
        padding: 20,
        minHeight: "100vh"
      }}
    >
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>School Portal</h2>
        <p style={{ margin: "8px 0 0", fontSize: 12, opacity: 0.9 }}>{userEmail ?? "Unknown user"}</p>
      </div>

      <nav style={{ display: "grid", gap: 8 }}>
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            style={{
              display: "block",
              padding: "8px 10px",
              borderRadius: 8,
              background: "rgba(255, 255, 255, 0.08)"
            }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

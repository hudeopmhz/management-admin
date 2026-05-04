export type RoleCode =
  | "super_admin"
  | "school_admin"
  | "registrar"
  | "teacher"
  | "accountant"
  | "content_manager"
  | "parent"
  | "student";

export type NavItem = {
  label: string;
  href: string;
  roles: RoleCode[];
};

export const navConfig: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    roles: ["super_admin", "school_admin", "registrar", "teacher", "accountant", "content_manager", "parent", "student"]
  },
  {
    label: "Admin Users",
    href: "/admin",
    roles: ["super_admin", "school_admin"]
  },
  {
    label: "Admin Staff",
    href: "/admin/staff",
    roles: ["super_admin", "school_admin"]
  },
  {
    label: "Admin Parents",
    href: "/admin/parents",
    roles: ["super_admin", "school_admin"]
  },
  {
    label: "Admin Students",
    href: "/admin/students",
    roles: ["super_admin", "school_admin", "registrar"]
  },
  {
    label: "Admin Academics",
    href: "/admin/academics",
    roles: ["super_admin", "school_admin", "registrar"]
  },
  {
    label: "Billing",
    href: "/admin/billing",
    roles: ["super_admin", "school_admin", "accountant"]
  },
  {
    label: "Admissions",
    href: "/staff/admissions/enquiries",
    roles: ["super_admin", "school_admin", "registrar"]
  },
  {
    label: "Teacher Classes",
    href: "/teacher",
    roles: ["teacher"]
  },
  {
    label: "Parent Children",
    href: "/parent",
    roles: ["parent"]
  }
];

export function canAccessNavItem(userRoles: string[], item: NavItem): boolean {
  return item.roles.some((role) => userRoles.includes(role));
}

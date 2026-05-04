import { getAuthMe } from "@/lib/auth/me";

export type SchoolAdminGuardResult = {
  me: NonNullable<Awaited<ReturnType<typeof getAuthMe>>>;
};

export async function requireSchoolAdmin(schoolId: string): Promise<SchoolAdminGuardResult> {
  const me = await getAuthMe();

  if (!me) {
    throw new Error("AUTH_REQUIRED");
  }

  const belongsToSchool = me.schools.some((school) => school.id === schoolId);
  if (!belongsToSchool) {
    throw new Error("TENANT_MISMATCH");
  }

  const isAdmin = me.roles.includes("school_admin") || me.roles.includes("super_admin");
  if (!isAdmin) {
    throw new Error("FORBIDDEN");
  }

  return { me };
}

export async function requireAdmissionsManager(schoolId: string): Promise<SchoolAdminGuardResult> {
  const me = await getAuthMe();

  if (!me) {
    throw new Error("AUTH_REQUIRED");
  }

  const belongsToSchool = me.schools.some((school) => school.id === schoolId);
  if (!belongsToSchool) {
    throw new Error("TENANT_MISMATCH");
  }

  const canManageAdmissions =
    me.roles.includes("school_admin") ||
    me.roles.includes("super_admin") ||
    me.roles.includes("registrar");

  if (!canManageAdmissions) {
    throw new Error("FORBIDDEN");
  }

  return { me };
}

export async function requireSisManager(schoolId: string): Promise<SchoolAdminGuardResult> {
  const me = await getAuthMe();

  if (!me) {
    throw new Error("AUTH_REQUIRED");
  }

  const belongsToSchool = me.schools.some((school) => school.id === schoolId);
  if (!belongsToSchool) {
    throw new Error("TENANT_MISMATCH");
  }

  const canManageSis =
    me.roles.includes("school_admin") ||
    me.roles.includes("super_admin") ||
    me.roles.includes("registrar");

  if (!canManageSis) {
    throw new Error("FORBIDDEN");
  }

  return { me };
}

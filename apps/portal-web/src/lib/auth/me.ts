import { createSupabaseServerClient } from "@/lib/supabase/server";

type UserRoleRow = {
  school_id: string;
  role_id: string;
};

type RoleRow = {
  id: string;
  code: string;
  name: string;
};

export type AuthMePayload = {
  user: {
    id: string;
    email: string | null;
  };
  profile: {
    id: string;
    full_name: string | null;
  } | null;
  schools: Array<{ id: string; name: string }>;
  activeSchool: { id: string; name: string } | null;
  roles: string[];
};

export async function getAuthMe(): Promise<AuthMePayload | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { error: parentMembershipError } = await supabase.rpc("ensure_parent_membership_for_user", {
    p_user_id: user.id
  });

  if (parentMembershipError) {
    console.warn("Parent membership auto-heal failed:", parentMembershipError.message);
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, full_name")
    .eq("id", user.id)
    .maybeSingle();

  const { data: userRoleRows, error: userRolesError } = await supabase
    .from("user_roles")
    .select("school_id, role_id")
    .eq("user_id", user.id)
    .returns<UserRoleRow[]>();

  if (userRolesError) {
    throw new Error(`Failed to fetch user roles: ${userRolesError.message}`);
  }

  const rows = userRoleRows ?? [];
  const uniqueSchoolIds = Array.from(new Set(rows.map((row) => row.school_id)));
  const uniqueRoleIds = Array.from(new Set(rows.map((row) => row.role_id)));

  const roleById = new Map<string, RoleRow>();

  if (uniqueRoleIds.length > 0) {
    const { data: rolesData, error: rolesError } = await supabase
      .from("roles")
      .select("id, code, name")
      .in("id", uniqueRoleIds)
      .returns<RoleRow[]>();

    if (rolesError) {
      throw new Error(`Failed to fetch role definitions: ${rolesError.message}`);
    }

    for (const role of rolesData ?? []) {
      roleById.set(role.id, role);
    }
  }

  const schoolNameById = new Map<string, string>();

  if (uniqueSchoolIds.length > 0) {
    const { data: schoolsData, error: schoolsError } = await supabase
      .from("schools")
      .select("id, name")
      .in("id", uniqueSchoolIds)
      .returns<Array<{ id: string; name: string }>>();

    if (schoolsError) {
      throw new Error(`Failed to fetch schools: ${schoolsError.message}`);
    }

    for (const school of schoolsData ?? []) {
      schoolNameById.set(school.id, school.name);
    }
  }

  const schools = uniqueSchoolIds.map((schoolId) => ({
    id: schoolId,
    name: schoolNameById.get(schoolId) ?? "Unknown School"
  }));

  const requestedActiveSchool = process.env.DEV_ACTIVE_SCHOOL_ID;
  const activeSchoolId =
    (requestedActiveSchool && uniqueSchoolIds.includes(requestedActiveSchool) ? requestedActiveSchool : undefined) ?? rows[0]?.school_id ?? null;

  const activeSchool = activeSchoolId ? schools.find((school) => school.id === activeSchoolId) ?? null : null;

  const roles = rows
    .filter((row) => activeSchoolId && row.school_id === activeSchoolId)
    .map((row) => roleById.get(row.role_id)?.code)
    .filter((value): value is string => Boolean(value));

  return {
    user: {
      id: user.id,
      email: user.email ?? null
    },
    profile: profile
      ? {
          id: profile.id,
          full_name: profile.full_name
        }
      : null,
    schools,
    activeSchool,
    roles: Array.from(new Set(roles))
  };
}

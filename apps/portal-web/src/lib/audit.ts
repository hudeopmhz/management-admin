import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuditEventInput = {
  schoolId: string;
  action: string;
  entity: string;
  entityId: string | null;
  metadata?: Record<string, unknown>;
};

export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { error } = await supabase.from("audit_log").insert({
    school_id: input.schoolId,
    actor_user_id: user.id,
    action: input.action,
    entity: input.entity,
    entity_id: input.entityId,
    metadata: input.metadata ?? {}
  });

  if (error) {
    // Audit logging should not block user flows in constrained dev environments.
    const compactMessage = error.message.replace(/\s+/g, " ").slice(0, 240);
    console.warn(`Audit log skipped: ${compactMessage}`);
  }
}

import type { Ctx } from "../auth/permissions";
import { auditEvent } from "../db/schema";

/** Records who did what. Pass ids and counts only, never question text or marks. */
export async function audit(
  ctx: Ctx,
  action: string,
  entityType: string,
  entityId: string,
  detail: Record<string, string | number> = {},
): Promise<void> {
  await ctx.db
    .insert(auditEvent)
    .values({ orgId: ctx.orgId, actorId: ctx.userId, action, entityType, entityId, detail });
}

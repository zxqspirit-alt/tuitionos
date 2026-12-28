import type { Db } from "../db/client";
import { AppError } from "../http/errors";

export type Role = "owner" | "reviewer" | "staff";

/** Who is acting. Built only from a verified session and membership row. */
export type Ctx = { db: Db; orgId: string; userId: string; role: Role };

const RULES = {
  "bank.read": ["owner", "reviewer", "staff"],
  "bank.write": ["owner", "staff"],
  "bank.review": ["owner", "reviewer"],
  "tests.read": ["owner", "reviewer", "staff"],
  "tests.write": ["owner", "staff"],
  "results.use": ["owner", "staff"],
  "revision.use": ["owner", "staff"],
  "org.manage": ["owner"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof RULES;

export const can = (role: Role, permission: Permission): boolean =>
  (RULES[permission] as readonly Role[]).includes(role);

export function requirePermission(ctx: Pick<Ctx, "role">, permission: Permission): void {
  if (!can(ctx.role, permission)) throw new AppError("denied", "Your role does not allow this.");
}

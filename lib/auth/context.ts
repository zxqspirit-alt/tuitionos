import "server-only";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "../db/client";
import { membership, organization } from "../db/schema";
import { AppError } from "../http/errors";
import { getAuth } from "./auth";
import { type Ctx, type Permission, can } from "./permissions";

export type Viewer = { ctx: Ctx; userName: string; orgName: string };

export async function viewerFrom(requestHeaders: Headers): Promise<Viewer | null> {
  const session = await (await getAuth()).api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const db = await getDb();
  const [row] = await db
    .select({ orgId: membership.orgId, role: membership.role, orgName: organization.name })
    .from(membership)
    .innerJoin(organization, eq(organization.id, membership.orgId))
    .where(and(eq(membership.userId, session.user.id), eq(membership.active, true)));
  if (!row) return null;
  return {
    ctx: { db, orgId: row.orgId, role: row.role, userId: session.user.id },
    userName: session.user.name,
    orgName: row.orgName,
  };
}

const currentViewer = cache(async () => viewerFrom(await headers()));

/** For pages: sends signed-out visitors to the login screen. */
export async function pageViewer(permission: Permission): Promise<Viewer> {
  const viewer = await currentViewer();
  if (!viewer) redirect("/login");
  if (!can(viewer.ctx.role, permission)) redirect("/today?denied=1");
  return viewer;
}

/** For API handlers. */
export async function apiContext(requestHeaders: Headers): Promise<Ctx> {
  const viewer = await viewerFrom(requestHeaders);
  if (!viewer) throw new AppError("no_session", "Sign in to continue.");
  return viewer.ctx;
}

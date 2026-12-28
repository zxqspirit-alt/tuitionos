import { and, eq } from "drizzle-orm";
import { audit } from "../audit/audit";
import { type Ctx, requirePermission } from "../auth/permissions";
import { asset } from "../db/schema";
import { newId } from "../db/ids";
import { AppError, invalid, notFound } from "../http/errors";
import { storage } from "../storage/storage";

export const MAX_IMAGE_BYTES = 1_000_000;
const MAX_SIDE = 4000;

/** Reads type and size from the file itself. The name and type sent by a browser are not trusted. */
export function inspectImage(data: Buffer): { mime: string; width: number; height: number } | null {
  if (data.length > 24 && data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    return { mime: "image/png", width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (data.length > 4 && data[0] === 0xff && data[1] === 0xd8) {
    let i = 2;
    while (i + 9 < data.length && data[i] === 0xff) {
      const marker = data[i + 1]!;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return {
          mime: "image/jpeg",
          height: data.readUInt16BE(i + 5),
          width: data.readUInt16BE(i + 7),
        };
      }
      i += 2 + data.readUInt16BE(i + 2);
    }
  }
  return null;
}

export async function saveImage(ctx: Ctx, data: Buffer): Promise<string> {
  requirePermission(ctx, "bank.write");
  if (data.length > MAX_IMAGE_BYTES)
    throw new AppError("too_large", "Use an image smaller than 1 MB.");
  const info = inspectImage(data);
  if (!info) throw invalid("Use a PNG or JPEG image.");
  if (info.width > MAX_SIDE || info.height > MAX_SIDE || !info.width || !info.height) {
    throw invalid(`Use an image up to ${MAX_SIDE} pixels on each side.`);
  }
  const id = newId();
  await storage.put(ctx.orgId, id, data);
  await ctx.db
    .insert(asset)
    .values({ id, orgId: ctx.orgId, mime: info.mime, bytes: data.length, createdBy: ctx.userId });
  await audit(ctx, "diagram.uploaded", "asset", id, { bytes: data.length });
  return id;
}

export async function readImage(ctx: Ctx, assetId: string) {
  requirePermission(ctx, "bank.read");
  const [row] = await ctx.db
    .select()
    .from(asset)
    .where(and(eq(asset.id, assetId), eq(asset.orgId, ctx.orgId)));
  if (!row) throw notFound("Diagram");
  return { mime: row.mime, data: await storage.get(ctx.orgId, assetId) };
}

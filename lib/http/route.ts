import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { ZodError, type ZodType } from "zod";
import { apiContext } from "../auth/context";
import type { Ctx } from "../auth/permissions";
import { AppError, invalid, type FieldErrors } from "./errors";
import { z } from "zod";

type Handler = (args: {
  ctx: Ctx;
  request: Request;
  params: Record<string, string>;
}) => Promise<unknown>;

const MAX_BODY = 2_000_000;

/** Browsers send Origin on every write. A write from another site is refused. */
function assertSameOrigin(request: Request): void {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) {
    throw new AppError("denied", "This request came from another site.");
  }
}

function assertIds(params: Record<string, string>): void {
  for (const value of Object.values(params)) {
    if (!z.uuid().safeParse(value).success) throw new AppError("not_found", "Not found.");
  }
}

/** Wraps an API handler with session, origin check, one response shape and a private-data-free log. */
export function route(operation: string, handler: Handler) {
  return async (
    request: Request,
    { params }: { params: Promise<Record<string, string> | undefined> },
  ) => {
    const requestId = randomUUID();
    const started = Date.now();
    let status = 200;
    let tenant = "-";
    try {
      assertSameOrigin(request);
      const ctx = await apiContext(request.headers);
      tenant = createHash("sha256").update(ctx.orgId).digest("hex").slice(0, 8);
      const ids = (await params) ?? {}; // Next.js sends no params to a fixed path
      assertIds(ids);
      const result = await handler({ ctx, request, params: ids });
      if (result instanceof Response) return result;
      return Response.json({ data: result ?? null });
    } catch (error) {
      const known =
        error instanceof AppError
          ? error
          : error instanceof ZodError
            ? invalid("Check the highlighted fields.", zodFields(error))
            : null;
      status = known?.status ?? 500;
      if (!known) console.error(requestId, error instanceof Error ? error.stack : "unknown error");
      return Response.json(
        {
          error: {
            code: known?.code ?? "server_error",
            message: known?.message ?? "Something went wrong. Nothing was saved. Please try again.",
            fieldErrors: known?.fieldErrors ?? {},
            requestId,
          },
        },
        { status },
      );
    } finally {
      if (process.env.NODE_ENV !== "test") {
        console.log(
          JSON.stringify({ requestId, tenant, operation, status, ms: Date.now() - started }),
        );
      }
    }
  };
}

export function zodFields(error: ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return fields;
}

export async function readJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw invalid("Send JSON.");
  }
  const text = await request.text();
  if (text.length > MAX_BODY) throw new AppError("too_large", "This request is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw invalid("The request could not be read.");
  }
  return schema.parse(body);
}

export const idempotencyKeyOf = (request: Request): string | null =>
  request.headers.get("idempotency-key")?.slice(0, 80) || null;

export const pdfResponse = ({ pdf, name }: { pdf: Buffer; name: string }) =>
  new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });

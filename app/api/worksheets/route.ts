import { idempotencyKeyOf, readJson, route } from "@/lib/http/route";
import { createWorksheet, listWorksheets } from "@/lib/services/worksheets";
import { listQuery, worksheetInput } from "@/lib/validation/schemas";

export const GET = route("worksheets.list", async ({ ctx, request }) =>
  listWorksheets(ctx, listQuery.parse(Object.fromEntries(new URL(request.url).searchParams)).page),
);
export const POST = route("worksheets.create", async ({ ctx, request }) => ({
  id: await createWorksheet(
    ctx,
    await readJson(request, worksheetInput),
    idempotencyKeyOf(request),
  ),
}));

import { idempotencyKeyOf, readJson, route } from "@/lib/http/route";
import { createTest, listTests } from "@/lib/services/tests";
import { listQuery, testInput } from "@/lib/validation/schemas";

export const GET = route("tests.list", async ({ ctx, request }) =>
  listTests(ctx, listQuery.parse(Object.fromEntries(new URL(request.url).searchParams))),
);
export const POST = route("tests.create", async ({ ctx, request }) => ({
  id: await createTest(ctx, await readJson(request, testInput), idempotencyKeyOf(request)),
}));

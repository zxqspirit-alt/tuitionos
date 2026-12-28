import { readJson, route } from "@/lib/http/route";
import { reopenResults, verifyResults } from "@/lib/services/results";
import { reopenInput, verifyInput } from "@/lib/validation/schemas";

export const POST = route("results.verify", async ({ ctx, request, params }) => {
  const { revisionId, lock } = await readJson(request, verifyInput);
  return verifyResults(ctx, params.id!, revisionId, lock);
});
export const DELETE = route("results.reopen", async ({ ctx, request, params }) =>
  reopenResults(ctx, params.id!, await readJson(request, reopenInput)),
);

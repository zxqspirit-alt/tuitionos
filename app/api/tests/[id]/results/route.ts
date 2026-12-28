import { readJson, route } from "@/lib/http/route";
import { getResults, saveResults } from "@/lib/services/results";
import { listQuery, resultsInput } from "@/lib/validation/schemas";

export const GET = route("results.read", async ({ ctx, request, params }) => {
  const query = listQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
  return getResults(ctx, params.id!, query.revisionId);
});
export const PUT = route("results.save", async ({ ctx, request, params }) =>
  saveResults(ctx, params.id!, await readJson(request, resultsInput)),
);

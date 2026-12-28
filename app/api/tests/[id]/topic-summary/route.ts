import { route } from "@/lib/http/route";
import { getInsights } from "@/lib/services/results";
import { listQuery } from "@/lib/validation/schemas";

export const GET = route("results.topics", async ({ ctx, request, params }) => {
  const query = listQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { topics, threshold } = await getInsights(ctx, params.id!, query.revisionId);
  return { topics, threshold };
});

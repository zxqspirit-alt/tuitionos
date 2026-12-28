import { route } from "@/lib/http/route";
import { resultsCsv } from "@/lib/services/results";
import { listQuery } from "@/lib/validation/schemas";

export const GET = route("results.export", async ({ ctx, request, params }) => {
  const query = listQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
  return new Response(await resultsCsv(ctx, params.id!, query.revisionId), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="marks.csv"',
      "Cache-Control": "private, no-store",
    },
  });
});

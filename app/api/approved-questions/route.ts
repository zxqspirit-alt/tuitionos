import { route } from "@/lib/http/route";
import { approvedVersions } from "@/lib/services/questions";
import { pickQuery } from "@/lib/validation/schemas";

const LIMIT = 100;

export const GET = route("approved_questions.list", async ({ ctx, request }) => {
  const filter = pickQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
  const found = await approvedVersions(ctx, filter);
  return { items: found.slice(0, LIMIT), total: found.length };
});

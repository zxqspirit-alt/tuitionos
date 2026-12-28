import { readJson, route } from "@/lib/http/route";
import { reviewVersion } from "@/lib/services/questions";
import { reviewInput } from "@/lib/validation/schemas";

export const POST = route("question_versions.review", async ({ ctx, request, params }) =>
  reviewVersion(ctx, params.id!, await readJson(request, reviewInput)),
);

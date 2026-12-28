import { route } from "@/lib/http/route";
import { submitForReview } from "@/lib/services/questions";

export const POST = route("question_versions.submit", async ({ ctx, params }) =>
  submitForReview(ctx, params.id!),
);

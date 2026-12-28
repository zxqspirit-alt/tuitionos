import { route } from "@/lib/http/route";
import { newQuestionVersion } from "@/lib/services/questions";

export const POST = route("questions.revise", async ({ ctx, params }) =>
  newQuestionVersion(ctx, params.id!),
);

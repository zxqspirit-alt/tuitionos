import { readJson, route } from "@/lib/http/route";
import { deleteDraft, saveDraft } from "@/lib/services/questions";
import { questionInput } from "@/lib/validation/schemas";

export const PATCH = route("question_versions.save", async ({ ctx, request, params }) =>
  saveDraft(ctx, params.id!, await readJson(request, questionInput)),
);
export const DELETE = route("question_versions.delete", async ({ ctx, params }) =>
  deleteDraft(ctx, params.id!),
);

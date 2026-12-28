import { idempotencyKeyOf, readJson, route } from "@/lib/http/route";
import { createQuestion, getQuestion, listQuestions } from "@/lib/services/questions";
import { bankQuery, questionInput } from "@/lib/validation/schemas";

export const GET = route("questions.list", async ({ ctx, request }) =>
  listQuestions(ctx, bankQuery.parse(Object.fromEntries(new URL(request.url).searchParams))),
);
export const POST = route("questions.create", async ({ ctx, request }) => {
  const id = await createQuestion(
    ctx,
    await readJson(request, questionInput),
    idempotencyKeyOf(request),
  );
  return { id, versionId: (await getQuestion(ctx, id)).versions[0]!.id };
});

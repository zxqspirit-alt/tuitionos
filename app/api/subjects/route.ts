import { readJson, route } from "@/lib/http/route";
import { addSubject } from "@/lib/services/settings";
import { subjectInput } from "@/lib/validation/schemas";

export const POST = route("subjects.add", async ({ ctx, request }) => ({
  id: await addSubject(ctx, await readJson(request, subjectInput)),
}));

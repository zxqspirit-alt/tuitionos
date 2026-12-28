import { readJson, route } from "@/lib/http/route";
import { addCode } from "@/lib/services/settings";
import { codeInput } from "@/lib/validation/schemas";

export const POST = route("student-codes.add", async ({ ctx, request }) => ({
  id: await addCode(ctx, await readJson(request, codeInput)),
}));

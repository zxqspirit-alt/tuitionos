import { readJson, route } from "@/lib/http/route";
import { checkBlueprint } from "@/lib/services/tests";
import { blueprintCheckInput } from "@/lib/validation/schemas";

export const POST = route("blueprints.check", async ({ ctx, request }) =>
  checkBlueprint(ctx, await readJson(request, blueprintCheckInput)),
);

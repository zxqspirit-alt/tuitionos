import { readJson, route } from "@/lib/http/route";
import { updateOrg } from "@/lib/services/settings";
import { orgInput } from "@/lib/validation/schemas";

export const PATCH = route("settings.save", async ({ ctx, request }) =>
  updateOrg(ctx, await readJson(request, orgInput)),
);

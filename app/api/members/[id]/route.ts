import { readJson, route } from "@/lib/http/route";
import { updateMember } from "@/lib/services/settings";
import { memberPatch } from "@/lib/validation/schemas";

export const PATCH = route("members.change", async ({ ctx, request, params }) =>
  updateMember(ctx, params.id!, await readJson(request, memberPatch)),
);

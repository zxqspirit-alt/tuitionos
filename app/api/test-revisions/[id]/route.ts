import { readJson, route } from "@/lib/http/route";
import { changeRevision, deleteDraftRevision } from "@/lib/services/tests";
import { lockInput, revisionChange } from "@/lib/validation/schemas";

export const PATCH = route("test_revisions.change", async ({ ctx, request, params }) =>
  changeRevision(ctx, params.id!, await readJson(request, revisionChange)),
);
export const DELETE = route("test_revisions.delete", async ({ ctx, request, params }) =>
  deleteDraftRevision(ctx, params.id!, (await readJson(request, lockInput)).lock),
);

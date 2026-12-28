import { readJson, route } from "@/lib/http/route";
import { approveRevision } from "@/lib/services/tests";
import { lockInput } from "@/lib/validation/schemas";

export const POST = route("test_revisions.approve", async ({ ctx, request, params }) =>
  approveRevision(ctx, params.id!, (await readJson(request, lockInput)).lock),
);

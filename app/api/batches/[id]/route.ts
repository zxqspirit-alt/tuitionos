import { readJson, route } from "@/lib/http/route";
import { assignBatch } from "@/lib/services/settings";
import { batchPatch } from "@/lib/validation/schemas";

export const PATCH = route("batches.assign", async ({ ctx, request, params }) =>
  assignBatch(ctx, params.id!, (await readJson(request, batchPatch)).teacherId),
);

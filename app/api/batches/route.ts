import { readJson, route } from "@/lib/http/route";
import { addBatch } from "@/lib/services/settings";
import { batchInput } from "@/lib/validation/schemas";

export const POST = route("batches.add", async ({ ctx, request }) => ({
  id: await addBatch(ctx, await readJson(request, batchInput)),
}));

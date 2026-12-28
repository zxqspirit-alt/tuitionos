import { route } from "@/lib/http/route";
import { cloneRevision } from "@/lib/services/tests";

export const POST = route("tests.revise", async ({ ctx, params }) => ({
  id: await cloneRevision(ctx, params.id!),
}));

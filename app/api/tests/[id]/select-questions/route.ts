import { readJson, route } from "@/lib/http/route";
import { fillSlots } from "@/lib/services/tests";
import { selectInput } from "@/lib/validation/schemas";

export const POST = route("tests.select", async ({ ctx, request, params }) =>
  fillSlots(ctx, params.id!, await readJson(request, selectInput)),
);

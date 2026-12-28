import { readJson, route } from "@/lib/http/route";
import { addTopic } from "@/lib/services/settings";
import { topicInput } from "@/lib/validation/schemas";

export const POST = route("topics.add", async ({ ctx, request }) => ({
  id: await addTopic(ctx, await readJson(request, topicInput)),
}));

import { readJson, route } from "@/lib/http/route";
import { listTemplates, saveTemplate } from "@/lib/services/tests";
import { templateInput } from "@/lib/validation/schemas";

export const GET = route("templates.list", async ({ ctx }) => listTemplates(ctx));
export const POST = route("templates.save", async ({ ctx, request }) =>
  saveTemplate(ctx, await readJson(request, templateInput)),
);

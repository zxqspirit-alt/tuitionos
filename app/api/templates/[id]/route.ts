import { route } from "@/lib/http/route";
import { deleteTemplate } from "@/lib/services/tests";

export const DELETE = route("templates.delete", async ({ ctx, params }) =>
  deleteTemplate(ctx, params.id!),
);

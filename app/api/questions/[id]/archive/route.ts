import { route } from "@/lib/http/route";
import { setArchived } from "@/lib/services/questions";

export const POST = route("questions.archive", async ({ ctx, params }) =>
  setArchived(ctx, params.id!, true),
);
export const DELETE = route("questions.restore", async ({ ctx, params }) =>
  setArchived(ctx, params.id!, false),
);

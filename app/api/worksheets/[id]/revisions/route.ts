import { route } from "@/lib/http/route";
import { reviseWorksheet } from "@/lib/services/worksheets";

export const POST = route("worksheets.revise", async ({ ctx, params }) => ({
  id: await reviseWorksheet(ctx, params.id!),
}));

import { route } from "@/lib/http/route";
import { approveWorksheet } from "@/lib/services/worksheets";

export const POST = route("worksheets.approve", async ({ ctx, params }) =>
  approveWorksheet(ctx, params.id!),
);

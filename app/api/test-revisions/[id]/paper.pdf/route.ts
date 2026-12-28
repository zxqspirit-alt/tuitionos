import { pdfResponse, route } from "@/lib/http/route";
import { paperPdf } from "@/lib/pdf/build";

export const GET = route("test_revisions.paper", async ({ ctx, params }) =>
  pdfResponse(await paperPdf(ctx, params.id!, "paper")),
);

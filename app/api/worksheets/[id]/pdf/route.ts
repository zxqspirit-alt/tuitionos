import { pdfResponse, route } from "@/lib/http/route";
import { worksheetPdf } from "@/lib/pdf/build";

export const GET = route("worksheets.worksheet", async ({ ctx, params }) =>
  pdfResponse(await worksheetPdf(ctx, params.id!, "worksheet")),
);

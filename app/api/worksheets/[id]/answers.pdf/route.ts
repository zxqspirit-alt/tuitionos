import { pdfResponse, route } from "@/lib/http/route";
import { worksheetPdf } from "@/lib/pdf/build";

export const GET = route("worksheets.answers", async ({ ctx, params }) =>
  pdfResponse(await worksheetPdf(ctx, params.id!, "answers")),
);

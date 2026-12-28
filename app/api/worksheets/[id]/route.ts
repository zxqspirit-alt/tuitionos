import { readJson, route } from "@/lib/http/route";
import { deleteWorksheetDraft, saveWorksheet } from "@/lib/services/worksheets";
import { worksheetInput } from "@/lib/validation/schemas";

export const PATCH = route("worksheets.save", async ({ ctx, request, params }) =>
  saveWorksheet(ctx, params.id!, await readJson(request, worksheetInput)),
);
export const DELETE = route("worksheets.delete", async ({ ctx, params }) =>
  deleteWorksheetDraft(ctx, params.id!),
);

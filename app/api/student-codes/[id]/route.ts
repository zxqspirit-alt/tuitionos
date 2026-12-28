import { readJson, route } from "@/lib/http/route";
import { deleteCode, setCodeActive } from "@/lib/services/settings";
import { codePatch } from "@/lib/validation/schemas";

export const PATCH = route("student_codes.change", async ({ ctx, request, params }) =>
  setCodeActive(ctx, params.id!, (await readJson(request, codePatch)).active),
);
export const DELETE = route("student_codes.delete", async ({ ctx, params }) =>
  deleteCode(ctx, params.id!),
);

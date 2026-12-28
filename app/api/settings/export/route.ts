import { route } from "@/lib/http/route";
import { exportAll } from "@/lib/services/settings";

export const GET = route(
  "settings.export",
  async ({ ctx }) =>
    new Response(JSON.stringify(await exportAll(ctx), null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="tuitionos-export.json"',
        "Cache-Control": "private, no-store",
      },
    }),
);

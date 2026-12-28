import { route } from "@/lib/http/route";
import { purgeExpired } from "@/lib/services/settings";

export const DELETE = route("settings.purge", async ({ ctx }) => ({
  deleted: await purgeExpired(ctx),
}));

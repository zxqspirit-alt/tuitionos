import { route } from "@/lib/http/route";
import { readImage } from "@/lib/services/assets";

export const GET = route("assets.read", async ({ ctx, params }) => {
  const { mime, data } = await readImage(ctx, params.id!);
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": mime, "Cache-Control": "private, max-age=3600" },
  });
});

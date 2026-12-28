import { AppError, invalid } from "@/lib/http/errors";
import { route } from "@/lib/http/route";
import { MAX_IMAGE_BYTES, saveImage } from "@/lib/services/assets";

export const POST = route("assets.upload", async ({ ctx, request }) => {
  // Leaves room for the form wrapper around the file.
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_IMAGE_BYTES + 10_000) {
    throw new AppError("too_large", "Use an image smaller than 1 MB.");
  }
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) throw invalid("Choose an image.");
  return { id: await saveImage(ctx, Buffer.from(await file.arrayBuffer())) };
});

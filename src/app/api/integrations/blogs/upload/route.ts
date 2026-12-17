import { isCloudinaryConfigured, uploadBuffer } from "@/server/cloudinary";
import { fail, json, withBlogApi } from "@/server/integrations/blogs-api";

// POST /api/integrations/blogs/upload — multipart form with a `file` field;
// returns the hosted URL for `featuredImage` or an <img src> in `content`.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// No SVG here: it can carry scripts.
const FORMATS = ["png", "jpg", "webp", "gif", "avif"];
const TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export function POST(request: Request) {
  return withBlogApi(request, async () => {
    if (!isCloudinaryConfigured) return fail(503, "Image hosting is not configured.");

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return fail(400, "Expected multipart form data.");
    }

    const file = form.get("file");
    if (!(file instanceof File)) return fail(400, "No file provided.");
    if (!TYPES.has(file.type)) return fail(415, "Use PNG, JPG, WEBP, GIF or AVIF.");
    if (file.size > MAX_BYTES) return fail(413, "File too large (max 5 MB).");

    const { secure_url } = await uploadBuffer(Buffer.from(await file.arrayBuffer()), {
      folder: "fillip/uploads",
      // Checked by Cloudinary against the real bytes, not the declared type.
      allowed_formats: FORMATS,
    });
    return json({ ok: true, url: secure_url }, 201);
  });
}

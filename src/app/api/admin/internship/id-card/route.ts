import { getSession } from "@/server/auth/session";
import { getRegistrationById } from "@/server/internship/queries";
import { authenticatedDownloadUrl } from "@/server/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/internship/id-card?id=<registrationId>&mode=view|download: admin-only.
// Streams a student's college ID card from Cloudinary behind auth, via the
// authenticated download endpoint (bypasses Cloudinary's raw PDF delivery block).
export async function GET(request: Request) {
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "download" ? "download" : "view";
  const reg = await getRegistrationById(searchParams.get("id") ?? "");
  if (!reg) return new Response("Not found", { status: 404 });
  if (!reg.idCard?.url) return new Response("No ID card on file", { status: 404 });

  const authUrl = authenticatedDownloadUrl(reg.idCard.url);
  let upstream = await fetch(authUrl).catch(() => null);
  if ((!upstream || !upstream.ok) && authUrl !== reg.idCard.url) {
    upstream = await fetch(reg.idCard.url).catch(() => null);
  }
  const upstreamType = upstream?.headers.get("content-type") ?? "";
  if (!upstream || !upstream.ok || /text\/html/i.test(upstreamType)) {
    console.error(`ID card proxy: Cloudinary fetch failed (${upstream?.status ?? "network error"}) for ${reg.id}.`);
    return new Response("ID card is currently unavailable.", { status: 502 });
  }

  // Buffer it (max a few MB): fetch() may have decompressed the body, so the upstream length can't be reused.
  const body = Buffer.from(await upstream.arrayBuffer());
  const filename = (reg.idCard.filename || "id-card").replace(/["\r\n]/g, "");

  return new Response(body, {
    headers: {
      "Content-Type": reg.idCard.type || upstreamType || "application/octet-stream",
      "Content-Disposition": `${mode === "download" ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

import { getSession } from "@/server/auth/session";
import { getRegistrationById } from "@/server/internship/queries";
import { loadIdCard } from "@/server/internship/id-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/internship/id-card?id=<registrationId>&mode=view|download: admin-only.
// Streams a student's college ID card (from Cloudinary or the database fallback) behind auth.
export async function GET(request: Request) {
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "download" ? "download" : "view";
  const reg = await getRegistrationById(searchParams.get("id") ?? "");
  if (!reg) return new Response("Not found", { status: 404 });
  if (!reg.idCard) return new Response("No ID card on file", { status: 404 });

  const file = await loadIdCard(reg);
  if (!file) return new Response("ID card is currently unavailable.", { status: 502 });

  const filename = (file.filename || "id-card").replace(/["\r\n]/g, "");
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "Content-Disposition": `${mode === "download" ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

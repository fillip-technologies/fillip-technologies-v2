import { getSession } from "@/server/auth/session";
import { getRegistrationById } from "@/server/internship/queries";
import { settingsForTrack } from "@/server/internship/certificate-config";
import { getCertificateSettings } from "@/server/internship/certificate-settings";
import { generateCertificatePdf } from "@/server/internship/certificate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/internship/certificate?id=<registrationId>&mode=view|download: admin-only.
// Builds the certificate of completion PDF for a student who has a certificate ID.
export async function GET(request: Request) {
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "download" ? "download" : "view";
  const settings = await getCertificateSettings();

  // Setup-page preview: sample student, saved settings.
  if (searchParams.get("preview")) {
    const sample = await generateCertificatePdf({ name: "Piyush Kumar", programme: "Python Programming", certificateId: "FT-CERT-0001" }, settingsForTrack(settings, searchParams.get("track") ?? ""));
    return new Response(new Uint8Array(sample), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="certificate-preview.pdf"', "Cache-Control": "private, no-store" },
    });
  }

  const reg = await getRegistrationById(searchParams.get("id") ?? "");
  if (!reg) return new Response("Not found", { status: 404 });
  // The ID typed on the page wins, so a certificate can be made without saving anything first.
  const typed = (searchParams.get("cid") ?? "").trim();
  const certificateId = /^[A-Za-z0-9][A-Za-z0-9\-_/.]{1,39}$/.test(typed) ? typed : reg.certificateId;
  if (!certificateId) return new Response("Enter a certificate ID first", { status: 400 });

  const pdf = await generateCertificatePdf({ name: reg.name, programme: reg.domain, certificateId }, settingsForTrack(settings, reg.trackId));
  const filename = `Certificate-${reg.registrationNo}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${mode === "download" ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

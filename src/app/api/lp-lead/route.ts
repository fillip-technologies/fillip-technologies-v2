import { NextResponse } from "next/server";
import { z } from "zod";
import { adLeadSchema, buildAdLead } from "@/server/ad-landing/lead";
import { insertLead } from "@/server/contact/queries";
import { resolveLeadLocation } from "@/server/contact/geo";
import { sendLeadNotification } from "@/server/contact/notify";
import { rateLimit, clientIp } from "@/lib/rate-limit";

// IP geolocation needs the Node runtime (outbound fetch + request headers).
export const runtime = "nodejs";

// Same spam guard as /api/contact: each submission writes a lead, sends an
// email and does a geo-IP lookup.
const MAX_SUBMISSIONS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

// POST /api/lp-lead: public. Creates a lead from an ad landing page form.
export async function POST(request: Request) {
  const limit = await rateLimit(`lp-lead:${clientIp(request)}`, MAX_SUBMISSIONS, WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = adLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fields: z.flattenError(parsed.error).fieldErrors },
      { status: 422 }
    );
  }

  // Honeypot filled: answer like a success so the bot moves on, store nothing.
  if (parsed.data.website) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  try {
    // No browser GPS on ad pages (the permission prompt costs conversions):
    // location comes from the IP alone.
    const location = await resolveLeadLocation(undefined, request);
    const lead = await insertLead({ ...(await buildAdLead(parsed.data)), location });

    // Best-effort: the lead is already saved, so a mail failure must not fail
    // the request.
    try {
      await sendLeadNotification(lead);
    } catch (mailErr) {
      console.error("Lead notification email failed:", mailErr);
    }

    return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/lp-lead failed:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

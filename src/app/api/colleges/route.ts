import { NextResponse } from "next/server";
import { searchColleges } from "@/server/internship/colleges";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

// GET /api/colleges?q=...: public typeahead for the internship form.
export async function GET(request: Request) {
  const limit = await rateLimit(`colleges:${clientIp(request)}`, 120, 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json({ colleges: [] }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
  }
  const q = new URL(request.url).searchParams.get("q") ?? "";
  try {
    const colleges = await searchColleges(q.slice(0, 100), 10);
    return NextResponse.json({ colleges }, { headers: { "Cache-Control": "public, max-age=30" } });
  } catch (err) {
    console.error("GET /api/colleges failed:", err);
    return NextResponse.json({ colleges: [] }, { status: 500 });
  }
}

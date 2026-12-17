import { NextResponse } from "next/server";
import { confirmPayment } from "@/server/internship/payment";
import { verifyWebhookSignature, type RazorpayPayment } from "@/server/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/razorpay/webhook: Razorpay server-to-server events. Confirms
// internship payments even if the student closed the tab right after paying.
// Dashboard setup: URL https://<site>/api/razorpay/webhook, events
// payment.captured + order.paid, secret = RAZORPAY_WEBHOOK_SECRET.
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature") ?? "")) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  let event: { event?: string; payload?: { payment?: { entity?: RazorpayPayment } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const payment = event.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    try {
      const result = await confirmPayment(payment.order_id, payment, "webhook");
      // Orders that aren't internship registrations are simply ignored.
      if (!result.ok && result.reason !== "Unknown order.") {
        console.error(`Razorpay webhook: ${payment.id} not confirmed: ${result.reason}`);
      }
    } catch (err) {
      console.error("Razorpay webhook failed:", err);
      return NextResponse.json({ ok: false }, { status: 500 }); // Razorpay retries
    }
  }
  return NextResponse.json({ ok: true });
}

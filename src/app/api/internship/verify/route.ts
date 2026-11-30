import { NextResponse } from "next/server";
import { verifyPaymentSchema } from "@/server/internship/schema";
import { confirmPayment } from "@/server/internship/payment";
import { verifyCheckoutSignature } from "@/server/razorpay";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

// POST /api/internship/verify: public. Razorpay Checkout success callback. The
// signature proves the response came from Razorpay; confirmPayment then checks
// the payment itself with Razorpay before marking the registration paid.
export async function POST(request: Request) {
  const limit = await rateLimit(`internship-verify:${clientIp(request)}`, 20, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false, message: "Too many attempts. Please try again later." }, { status: 429 });

  const parsed = verifyPaymentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid payment response." }, { status: 400 });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;

  if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
    return NextResponse.json({ ok: false, message: "Payment could not be verified." }, { status: 400 });
  }

  try {
    const result = await confirmPayment(orderId, paymentId, "checkout");
    if (!result.ok) {
      console.error(`Internship payment ${paymentId} not confirmed: ${result.reason}`);
      return NextResponse.json(
        { ok: false, message: "We couldn't confirm your payment yet. If money was deducted, it will be confirmed automatically, or contact us." },
        { status: 409 }
      );
    }
    return NextResponse.json({ ok: true, registrationNo: result.registration.registrationNo, paymentId });
  } catch (err) {
    console.error("POST /api/internship/verify failed:", err);
    return NextResponse.json(
      { ok: false, message: "We couldn't confirm your payment yet. If money was deducted, it will be confirmed automatically, or contact us." },
      { status: 502 }
    );
  }
}

import "server-only";
import { capturePayment, fetchOrderPayments, fetchPayment, type RazorpayPayment } from "@/server/razorpay";
import { REGISTRATION_AMOUNT_PAISE } from "./constants";
import { getRegistrationByOrderId, markRegistrationPaid, type Registration } from "./queries";
import { notifyTeamOfRegistration, sendPaymentReceipt } from "./mail";
import { loadIdCard } from "./id-card";

export type ConfirmResult =
  | { ok: true; registration: Registration; newlyPaid: boolean }
  | { ok: false; reason: string };

/**
 * Confirm a Razorpay payment for an internship order, using Razorpay's own
 * record of the payment (never the browser's word): it must belong to the
 * order, be for the full fee, and be captured (an authorized payment is
 * captured here). Then mark the registration paid and, the first time only,
 * send the emails.
 */
export async function confirmPayment(
  orderId: string,
  payment: RazorpayPayment | string,
  via: "checkout" | "webhook" | "admin-sync"
): Promise<ConfirmResult> {
  const reg = await getRegistrationByOrderId(orderId);
  if (!reg) return { ok: false, reason: "Unknown order." };
  if (reg.payment.paymentId) return { ok: true, registration: reg, newlyPaid: false }; // already confirmed

  let p = typeof payment === "string" ? await fetchPayment(payment) : payment;
  if (p.order_id !== orderId) return { ok: false, reason: "Payment does not belong to this order." };
  if (p.currency !== "INR" || p.amount !== REGISTRATION_AMOUNT_PAISE) return { ok: false, reason: "Payment amount mismatch." };
  if (p.status === "authorized") p = await capturePayment(p.id, p.amount);
  if (p.status !== "captured") return { ok: false, reason: `Payment is ${p.status}.` };

  const { registration, newlyPaid } = await markRegistrationPaid(orderId, {
    paymentId: p.id,
    method: p.method,
    paidAt: new Date(p.created_at * 1000),
    via,
  });
  if (!registration) return { ok: false, reason: "Unknown order." };

  if (newlyPaid) {
    // Best-effort: the payment is recorded; a mail failure must not undo that.
    const card = await loadIdCard(registration).catch(() => null);
    const ext = card?.filename.split(".").pop() || "file";
    const safeName = registration.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "student";
    const results = await Promise.allSettled([
      notifyTeamOfRegistration(
        registration,
        card ? [{ filename: `id-card-${safeName}.${ext}`, content: card.bytes, contentType: card.type }] : []
      ),
      sendPaymentReceipt(registration),
    ]);
    for (const r of results) if (r.status === "rejected") console.error("Internship email failed:", r.reason);
  }
  return { ok: true, registration, newlyPaid };
}

/** Admin "Check Razorpay": look up the order's payments and confirm a successful one. */
export async function syncOrderPayment(orderId: string): Promise<ConfirmResult> {
  const payments = await fetchOrderPayments(orderId);
  const good = payments.find((p) => p.status === "captured") ?? payments.find((p) => p.status === "authorized");
  if (!good) {
    const last = payments[0];
    return { ok: false, reason: last ? `No successful payment yet (last attempt: ${last.status}).` : "No payment attempts on this order yet." };
  }
  return confirmPayment(orderId, good, "admin-sync");
}

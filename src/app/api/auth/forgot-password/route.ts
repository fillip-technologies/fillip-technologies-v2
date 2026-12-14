import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { requestOtpForConfiguredAdmin } from "@/server/auth/reset";

const MAX_REQUESTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * POST /api/auth/forgot-password
 * Sends a 6-digit OTP directly to the email configured in `SEND_MAIL` (.env).
 * Body `{ resend?: boolean }` controls whether an already-active OTP is reused
 * (initial page visit) or replaced with a fresh OTP (explicit resend).
 */
export async function POST(request: Request) {
  const limit = await rateLimit(`auth-reset-req:${clientIp(request)}`, MAX_REQUESTS, WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many OTP requests. Please try again in ${Math.max(1, Math.ceil(limit.retryAfter / 60))} minute(s).`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let forceResend = false;
  try {
    const body = (await request.json()) as { resend?: unknown };
    forceResend = body?.resend === true;
  } catch {
    // Empty body defaults to initial send.
  }

  try {
    const result = await requestOtpForConfiguredAdmin({ forceResend });
    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result.error,
          resendAvailableAt: result.resendAvailableAt ?? null,
        },
        { status: 429 }
      );
    }

    return NextResponse.json({
      ok: true,
      alreadyActive: result.alreadyActive,
      resendAvailableAt: result.resendAvailableAt,
      maskedRecipient: result.maskedRecipient,
      message: result.alreadyActive
        ? `An OTP has already been sent to ${result.maskedRecipient}. Enter it below or resend when available.`
        : `A 6-digit OTP has been sent to ${result.maskedRecipient}.`,
    });
  } catch (err) {
    console.error("[api/auth/forgot-password] Failed to send OTP:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to send OTP email right now. Please check your SMTP configuration.",
      },
      { status: 500 }
    );
  }
}

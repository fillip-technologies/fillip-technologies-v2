"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ipFromHeaders, rateLimit } from "@/lib/rate-limit";
import { hashPassword } from "./password";
import { updateAdminPassword } from "./queries";
import {
  clearResetSessionCookie,
  createResetSessionCookie,
  getResetSession,
  verifyOtpForConfiguredAdmin,
} from "./reset";
import type { ResetPasswordState, VerifyOtpState } from "./types";

const verifyOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP from your email"),
});

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .max(128, "Password must be at most 128 characters long"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const VERIFY_MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

async function getClientIp(): Promise<string> {
  return ipFromHeaders(await headers());
}

export async function verifyResetOtpAction(
  _prevState: VerifyOtpState,
  formData: FormData
): Promise<VerifyOtpState> {
  const ip = await getClientIp();
  const limit = await rateLimit(`auth-reset-otp:${ip}`, VERIFY_MAX_ATTEMPTS, WINDOW_MS);
  if (!limit.ok) {
    return {
      error: "Too many verification attempts. Please try again later.",
    };
  }

  const parsed = verifyOtpSchema.safeParse({
    otp: formData.get("otp"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter a valid 6-digit OTP.",
    };
  }

  let result;
  try {
    result = await verifyOtpForConfiguredAdmin(parsed.data.otp);
  } catch (err) {
    console.error("[auth/reset] OTP verification failed:", err);
    return {
      error:
        err instanceof Error
          ? err.message
          : "Unable to verify OTP right now. Please try again.",
    };
  }

  if (!result.ok) {
    return { error: result.error };
  }

  await createResetSessionCookie({
    userId: result.admin.id,
    email: result.admin.email,
    sessionVersion: result.admin.session_version,
  });

  redirect("/admin/reset-password");
}

export async function resetPasswordAction(
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const ip = await getClientIp();
  const limit = await rateLimit(`auth-reset-pw:${ip}`, VERIFY_MAX_ATTEMPTS, WINDOW_MS);
  if (!limit.ok) {
    return { error: "Too many attempts. Please try again later." };
  }

  const resetSession = await getResetSession();
  if (!resetSession) {
    return {
      error: "Your password reset session has expired. Please verify a new OTP.",
      expired: true,
    };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please enter a valid matching password.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const updated = await updateAdminPassword(resetSession.email, passwordHash);

  if (!updated) {
    await clearResetSessionCookie();
    return {
      error: "Account no longer exists or could not be updated. Please request a new OTP.",
      expired: true,
    };
  }

  await clearResetSessionCookie();
  redirect("/admin/login?reset=success");
}

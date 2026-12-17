import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { dbConnect } from "@/lib/db";
import { AdminPasswordResetModel } from "@/server/db/models";
import { ensureResetMailReady, sendPasswordResetOtpEmail } from "./mail";
import { getAdminById, resolveResetTargetAdmin, type AdminUser } from "./queries";

export const OTP_TTL_MINUTES = 10;
export const OTP_TTL_MS = OTP_TTL_MINUTES * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

const RESET_COOKIE_NAME = "admin_reset_token";
const RESET_TOKEN_PURPOSE = "admin_password_reset";
const RESET_TOKEN_MAX_AGE_SECONDS = 10 * 60; // 10 minutes

const globalForOtp = globalThis as unknown as {
  _otpInFlight?: Map<string, Promise<RequestOtpResult>>;
};
const otpInFlight =
  globalForOtp._otpInFlight ?? (globalForOtp._otpInFlight = new Map());

export type ResetSessionPayload = {
  userId: string;
  email: string;
  sessionVersion: number;
  purpose: typeof RESET_TOKEN_PURPOSE;
};

function getSecretString(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set. Add it to .env / .env.local (see .env.example).");
  }
  return secret;
}

function getJwtKey(): Uint8Array {
  return new TextEncoder().encode(getSecretString());
}

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  if (!domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

function generateOtp(): string {
  return crypto.randomInt(100_000, 1_000_000).toString();
}

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHmac("sha256", getSecretString())
    .update(`${email.toLowerCase()}:${otp}`)
    .digest("hex");
}

function verifyOtpHash(email: string, otp: string, storedHex: string): boolean {
  const candidateHex = hashOtp(email, otp);
  const a = Buffer.from(candidateHex, "hex");
  const b = Buffer.from(storedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function createResetSessionCookie(params: {
  userId: string;
  email: string;
  sessionVersion: number;
}): Promise<void> {
  const payload: ResetSessionPayload = {
    userId: params.userId,
    email: params.email,
    sessionVersion: params.sessionVersion,
    purpose: RESET_TOKEN_PURPOSE,
  };

  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${RESET_TOKEN_MAX_AGE_SECONDS}s`)
    .sign(getJwtKey());

  const cookieStore = await cookies();
  cookieStore.set(RESET_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: RESET_TOKEN_MAX_AGE_SECONDS,
  });
}

export async function clearResetSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(RESET_COOKIE_NAME);
}

/** Read and verify the short-lived reset-password cookie against current DB state. */
export async function getResetSession(): Promise<ResetSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(RESET_COOKIE_NAME)?.value;
  if (!token) return null;

  let payload: ResetSessionPayload;
  try {
    const verified = await jwtVerify(token, getJwtKey(), { algorithms: ["HS256"] });
    const raw = verified.payload;
    if (
      raw.purpose !== RESET_TOKEN_PURPOSE ||
      typeof raw.userId !== "string" ||
      typeof raw.email !== "string" ||
      typeof raw.sessionVersion !== "number"
    ) {
      return null;
    }
    payload = {
      userId: raw.userId,
      email: raw.email,
      sessionVersion: raw.sessionVersion,
      purpose: RESET_TOKEN_PURPOSE,
    };
  } catch {
    return null;
  }

  // Ensure the account still exists and its password hasn't changed since OTP verification.
  const admin = await getAdminById(payload.userId);
  if (!admin || admin.session_version !== payload.sessionVersion) {
    return null;
  }

  return payload;
}

export type ActiveOtpStatus = {
  hasActiveOtp: boolean;
  resendAvailableAt: number | null;
  maskedRecipient: string | null;
  configError: string | null;
};

/** Inspect whether an unconsumed, unexpired OTP is already active (without sending mail). */
export async function getActiveOtpStatus(): Promise<ActiveOtpStatus> {
  let to: string;
  try {
    ({ to } = await ensureResetMailReady());
    getSecretString();
  } catch (err) {
    return {
      hasActiveOtp: false,
      resendAvailableAt: null,
      maskedRecipient: null,
      configError: err instanceof Error ? err.message : "Reset email configuration is incomplete.",
    };
  }

  try {
    const admin = await resolveResetTargetAdmin(to);
    await dbConnect();
    const latest = await AdminPasswordResetModel.findOne({
      admin_email: admin.email,
      consumed_at: null,
      expires_at: { $gt: new Date() },
    })
      .sort({ created_at: -1 })
      .lean();

    if (!latest) {
      return {
        hasActiveOtp: false,
        resendAvailableAt: null,
        maskedRecipient: maskEmail(to),
        configError: null,
      };
    }

    const cooldownEnds = new Date(latest.created_at).getTime() + OTP_RESEND_COOLDOWN_MS;
    return {
      hasActiveOtp: true,
      resendAvailableAt: cooldownEnds > Date.now() ? cooldownEnds : null,
      maskedRecipient: maskEmail(to),
      configError: null,
    };
  } catch (err) {
    return {
      hasActiveOtp: false,
      resendAvailableAt: null,
      maskedRecipient: maskEmail(to),
      configError: err instanceof Error ? err.message : "Unable to check reset status.",
    };
  }
}

export type RequestOtpResult =
  | { ok: true; alreadyActive: boolean; resendAvailableAt: number | null; maskedRecipient: string }
  | { ok: false; error: string; resendAvailableAt?: number | null };

async function performOtpRequest(options?: { forceResend?: boolean }): Promise<RequestOtpResult> {
  const { to } = await ensureResetMailReady();
  getSecretString();

  const admin = await resolveResetTargetAdmin(to);
  await dbConnect();

  const now = new Date();
  const latest = await AdminPasswordResetModel.findOne({
    admin_email: admin.email,
    consumed_at: null,
    expires_at: { $gt: now },
  })
    .sort({ created_at: -1 })
    .lean();

  if (latest) {
    const createdAtMs = new Date(latest.created_at).getTime();
    const cooldownEnds = createdAtMs + OTP_RESEND_COOLDOWN_MS;
    const elapsed = Date.now() - createdAtMs;

    if (!options?.forceResend) {
      // Automatic initial check / refresh: reuse existing active OTP instead of sending duplicates.
      return {
        ok: true,
        alreadyActive: true,
        resendAvailableAt: cooldownEnds > Date.now() ? cooldownEnds : null,
        maskedRecipient: maskEmail(to),
      };
    }

    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.max(1, Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000));
      return {
        ok: false,
        error: `Please wait ${waitSeconds}s before requesting another OTP.`,
        resendAvailableAt: cooldownEnds,
      };
    }
  }

  // Invalidate any prior unconsumed OTPs for this admin before issuing a fresh one.
  await AdminPasswordResetModel.deleteMany({
    admin_email: admin.email,
    consumed_at: null,
  });

  const otp = generateOtp();
  const createdDoc = await AdminPasswordResetModel.create({
    admin_email: admin.email,
    sent_to: to,
    otp_hash: hashOtp(admin.email, otp),
    attempts: 0,
    expires_at: new Date(now.getTime() + OTP_TTL_MS),
    consumed_at: null,
    created_at: now,
  });

  try {
    await sendPasswordResetOtpEmail({
      adminEmail: admin.email,
      otp,
      expiresInMinutes: OTP_TTL_MINUTES,
    });
  } catch (err) {
    // Clean up the stored OTP if SMTP delivery fails so the user can retry cleanly.
    await AdminPasswordResetModel.deleteOne({ _id: createdDoc._id }).catch(() => {});
    throw err;
  }

  return {
    ok: true,
    alreadyActive: false,
    resendAvailableAt: now.getTime() + OTP_RESEND_COOLDOWN_MS,
    maskedRecipient: maskEmail(to),
  };
}

/**
 * Send (or reuse, if non-forced and still active) an OTP email to `SEND_MAIL`.
 * Deduplicates concurrent calls (e.g. React StrictMode double-mount in dev).
 */
export async function requestOtpForConfiguredAdmin(
  options?: { forceResend?: boolean }
): Promise<RequestOtpResult> {
  const key = options?.forceResend ? "resend" : "initial";
  const existing = otpInFlight.get(key);
  if (existing) return existing;

  const promise = performOtpRequest(options).finally(() => {
    otpInFlight.delete(key);
  });
  otpInFlight.set(key, promise);
  return promise;
}

export type VerifyOtpResult =
  | { ok: true; admin: AdminUser }
  | { ok: false; error: string };

export async function verifyOtpForConfiguredAdmin(rawOtp: string): Promise<VerifyOtpResult> {
  const otp = rawOtp.trim();
  const { to } = await ensureResetMailReady();
  getSecretString();

  const admin = await resolveResetTargetAdmin(to);
  await dbConnect();

  const now = new Date();
  const record = await AdminPasswordResetModel.findOne({
    admin_email: admin.email,
    consumed_at: null,
    expires_at: { $gt: now },
  })
    .sort({ created_at: -1 })
    .lean();

  if (!record) {
    return { ok: false, error: "Invalid or expired OTP. Click Resend OTP to get a new code." };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    await AdminPasswordResetModel.updateOne(
      { _id: record._id, consumed_at: null },
      { $set: { consumed_at: now } }
    );
    return { ok: false, error: "Too many incorrect attempts. Click Resend OTP for a new code." };
  }

  const matched = verifyOtpHash(admin.email, otp, record.otp_hash);
  if (!matched) {
    const updated = await AdminPasswordResetModel.findOneAndUpdate(
      { _id: record._id, consumed_at: null },
      { $inc: { attempts: 1 } },
      { new: true }
    ).lean();

    if (updated && updated.attempts >= MAX_OTP_ATTEMPTS) {
      await AdminPasswordResetModel.updateOne(
        { _id: record._id, consumed_at: null },
        { $set: { consumed_at: new Date() } }
      );
      return { ok: false, error: "Too many incorrect attempts. Click Resend OTP for a new code." };
    }

    return { ok: false, error: "Invalid OTP. Please check the code and try again." };
  }

  // Atomically consume the OTP so concurrent submissions cannot reuse it.
  const consumed = await AdminPasswordResetModel.findOneAndUpdate(
    { _id: record._id, consumed_at: null, expires_at: { $gt: now } },
    { $set: { consumed_at: now } },
    { new: true }
  ).lean();

  if (!consumed) {
    return { ok: false, error: "Invalid or expired OTP. Click Resend OTP to get a new code." };
  }

  return { ok: true, admin };
}

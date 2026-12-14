import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { z } from "zod";
import { COMPANY } from "@/data/pricing";

const globalForMail = globalThis as unknown as { authResetTransporter?: Transporter };

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || process.env.MAIL_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || process.env.MAIL_PORT || 587);
  const user = process.env.SMTP_USER?.trim() || process.env.MAIL_USERNAME?.trim();
  const pass = process.env.SMTP_PASS || process.env.MAIL_PASSWORD;
  const encryption = process.env.MAIL_ENCRYPTION?.trim().toLowerCase();

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP is not configured. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS (or MAIL_HOST/MAIL_PORT/MAIL_USERNAME/MAIL_PASSWORD) in .env / .env.local."
    );
  }

  return { host, port, user, pass, secure: port === 465 || encryption === "ssl" };
}

function getTransporter(): Transporter {
  if (globalForMail.authResetTransporter) return globalForMail.authResetTransporter;

  const { host, port, user, pass, secure } = getSmtpConfig();
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure, // true for 465/SSL, false for 587/STARTTLS
    auth: { user, pass },
  });

  globalForMail.authResetTransporter = transporter;
  return transporter;
}

/**
 * Returns the recovery inbox configured in `.env` (`SEND_MAIL`) and
 * validates that both SMTP and the recipient email are configured.
 */
export function ensureResetMailReady(): { to: string; from: string } {
  const { user } = getSmtpConfig();
  const rawRecipient =
    process.env.SEND_MAIL?.trim() ||
    process.env.send_mail?.trim() ||
    process.env.ADMIN_RESET_EMAIL?.trim() ||
    "";
  const parsedRecipient = z.email().safeParse(rawRecipient);

  if (!parsedRecipient.success) {
    throw new Error(
      "SEND_MAIL is missing or invalid. Set a valid email address in .env / .env.local."
    );
  }

  const from =
    process.env.SMTP_FROM?.trim() ||
    process.env.MAIL_FROM_ADDRESS?.trim() ||
    `${COMPANY.name} <${user}>`;
  return { to: parsedRecipient.data.toLowerCase(), from };
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildResetOtpHtml(params: {
  adminEmail: string;
  otp: string;
  expiresInMinutes: number;
}): string {
  const { adminEmail, otp, expiresInMinutes } = params;
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">
    <div style="background:#081C2E;color:#fff;padding:20px 24px">
      <div style="font-size:16px;font-weight:700">${esc(COMPANY.name)}</div>
      <div style="font-size:11px;color:#38bdf8">Admin Password Reset</div>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6">
      <p style="margin:0 0 12px">A password reset was requested for admin account <strong>${esc(adminEmail)}</strong>.</p>
      <p style="margin:0 0 16px">Use the following one-time verification code to continue to the password reset page:</p>
      <div style="margin:20px 0;padding:16px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;text-align:center">
        <span style="font-family:'Courier New',Courier,monospace;font-size:28px;font-weight:700;letter-spacing:8px;color:#081C2E">${esc(otp)}</span>
      </div>
      <p style="margin:0 0 8px;font-size:13px;color:#475569">
        This code expires in <strong>${expiresInMinutes} minutes</strong> and can only be used once.
      </p>
      <p style="margin:0;font-size:12px;color:#64748b">
        If you did not request an admin password reset, you can safely ignore this email.
      </p>
    </div>
  </div>`;
}

export async function sendPasswordResetOtpEmail(params: {
  adminEmail: string;
  otp: string;
  expiresInMinutes: number;
}): Promise<void> {
  const { to, from } = ensureResetMailReady();
  const transporter = getTransporter();
  const { adminEmail, otp, expiresInMinutes } = params;

  await transporter.sendMail({
    from,
    to,
    subject: `Admin Password Reset OTP — ${COMPANY.name}`,
    text: [
      `${COMPANY.name} — Admin Password Reset`,
      "",
      `A password reset was requested for admin account: ${adminEmail}`,
      `Your 6-digit OTP is: ${otp}`,
      "",
      `This OTP expires in ${expiresInMinutes} minutes and can only be used once.`,
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),
    html: buildResetOtpHtml({ adminEmail, otp, expiresInMinutes }),
  });
}

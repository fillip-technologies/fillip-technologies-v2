"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { COMPANY } from "@/data/pricing";
import { getSession } from "@/server/auth/session";
import { smtpSettingsSchema, type SmtpSettingsParsed } from "./smtp-schema";
import {
  deleteSmtpSettingsRow,
  formatFrom,
  getSavedSmtpSettings,
  saveSmtpSettingsRow,
} from "./smtp-settings";
import { createSmtpTransport, invalidateSmtpCache } from "./transport";
import { MAIL_PROFILES, MAIL_PROFILE_LABELS, type MailProfile, type SmtpActionState } from "./smtp-types";

/** Admin page of each profile's settings. */
const PAGE: Record<MailProfile, string> = {
  general: "/admin/settings/smtp",
  internship: "/admin/internship/mail-settings",
};
const UNAUTHORIZED: SmtpActionState = { ok: false, message: "Your session has expired. Please sign in again." };

const BAD_PROFILE: SmtpActionState = { ok: false, message: "Unknown mail profile." };
const isProfile = (p: unknown): p is MailProfile => (MAIL_PROFILES as readonly unknown[]).includes(p);

type Ready = { ok: true; data: SmtpSettingsParsed & { password: string } } | { ok: false; state: SmtpActionState };

/** Validate the form; fill a blank password from the saved settings. */
async function prepare(profile: MailProfile, raw: unknown): Promise<Ready> {
  const parsed = smtpSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      state: { ok: false, message: "Please fix the highlighted fields.", errors: z.flattenError(parsed.error).fieldErrors },
    };
  }
  let password = parsed.data.password;
  if (!password) {
    const saved = await getSavedSmtpSettings(profile);
    // Only reuse the saved password for the same server and login, so it can
    // never be sent to a different host.
    const sameAccount =
      saved?.view.host.toLowerCase() === parsed.data.host.toLowerCase() && saved.view.username === parsed.data.username;
    if (!saved?.password || !sameAccount) {
      const message = saved?.password
        ? "You changed the host or username, so enter the password again."
        : "Enter the SMTP password.";
      return { ok: false, state: { ok: false, message, errors: { password: [message] } } };
    }
    password = saved.password;
  }
  return { ok: true, data: { ...parsed.data, password } };
}

/** Turn nodemailer/SMTP errors into something an admin can act on. */
function explain(err: unknown): string {
  const e = err as { code?: string; responseCode?: number; message?: string };
  const msg = e?.message ?? String(err);
  if (e?.code === "EAUTH" || e?.responseCode === 535 || e?.responseCode === 534) {
    return `Login rejected by the server. Check the username and password. For Gmail, use an App Password (Google Account → Security → App passwords), not your normal password. (${msg})`;
  }
  if (e?.code === "ETIMEDOUT" || e?.code === "ECONNECTION" || e?.code === "ESOCKET") {
    return `Couldn't connect. Check the host, port and security type (587 usually needs STARTTLS, 465 needs SSL/TLS). (${msg})`;
  }
  if (e?.code === "EDNS" || /ENOTFOUND|EAI_AGAIN/.test(msg)) return `Host not found. Check the SMTP host name. (${msg})`;
  return msg;
}

async function verify(d: SmtpSettingsParsed & { password: string }) {
  const t = createSmtpTransport({ ...d, requireTls: d.security === "starttls" });
  try {
    await t.verify();
    return t;
  } catch (err) {
    t.close();
    throw err;
  }
}

/** Check the connection, then save. Nothing is saved if the server rejects the settings. */
export async function saveSmtpSettingsAction(profile: MailProfile, raw: unknown): Promise<SmtpActionState> {
  const session = await getSession();
  if (!session) return UNAUTHORIZED;
  if (!isProfile(profile)) return BAD_PROFILE;

  const ready = await prepare(profile, raw);
  if (!ready.ok) return ready.state;

  try {
    (await verify(ready.data)).close();
  } catch (err) {
    return { ok: false, message: `Not saved. ${explain(err)}` };
  }

  try {
    await saveSmtpSettingsRow(profile, ready.data, session.email);
  } catch (err) {
    console.error("saveSmtpSettingsAction failed:", err);
    return { ok: false, message: "Connection works, but saving failed. Please try again." };
  }
  invalidateSmtpCache();
  revalidatePath(PAGE[profile]);
  return {
    ok: true,
    message:
      profile === "internship"
        ? "Saved. Internship emails now go out from this account."
        : "Saved. Site emails now use these settings.",
  };
}

/** Send a test email with the settings in the form (saved or not). */
export async function sendSmtpTestAction(profile: MailProfile, raw: unknown, to: string): Promise<SmtpActionState> {
  const session = await getSession();
  if (!session) return UNAUTHORIZED;
  if (!isProfile(profile)) return BAD_PROFILE;

  const recipient = z.email().safeParse(to.trim());
  if (!recipient.success) return { ok: false, message: "Enter a valid email address to send the test to.", errors: { testTo: ["Enter a valid email."] } };

  const ready = await prepare(profile, raw);
  if (!ready.ok) return ready.state;
  const d = ready.data;

  let transport;
  try {
    transport = await verify(d);
  } catch (err) {
    return { ok: false, message: explain(err) };
  }

  const from = formatFrom(d.fromName || COMPANY.name, d.fromEmail || d.username);
  try {
    await transport.sendMail({
      from,
      to: recipient.data,
      replyTo: d.replyTo || undefined,
      subject: `SMTP test (${MAIL_PROFILE_LABELS[profile]}) — ${COMPANY.name}`,
      text: `This is a test email from the ${COMPANY.name} admin panel.\n\nProfile: ${MAIL_PROFILE_LABELS[profile]}\nServer: ${d.host}:${d.port} (${d.security})\nFrom: ${from}\nSent by: ${session.email}\n\nIf you can read this, the SMTP settings work.`,
    });
  } catch (err) {
    return { ok: false, message: `Connected, but sending failed. ${explain(err)}` };
  } finally {
    transport.close();
  }
  return { ok: true, message: `Test email sent to ${recipient.data}. Check the inbox (and spam folder).` };
}

/** Remove a profile's saved settings: internship falls back to general, general to the SMTP_* env settings. */
export async function removeSmtpSettingsAction(profile: MailProfile): Promise<SmtpActionState> {
  if (!(await getSession())) return UNAUTHORIZED;
  if (!isProfile(profile)) return BAD_PROFILE;
  try {
    await deleteSmtpSettingsRow(profile);
  } catch (err) {
    console.error("removeSmtpSettingsAction failed:", err);
    return { ok: false, message: "Couldn't remove the settings. Please try again." };
  }
  invalidateSmtpCache();
  revalidatePath(PAGE[profile]);
  return {
    ok: true,
    message:
      profile === "internship"
        ? "Internship settings removed. Internship emails now use the General settings."
        : "Saved settings removed. The site now uses the SMTP settings from .env (if set).",
  };
}

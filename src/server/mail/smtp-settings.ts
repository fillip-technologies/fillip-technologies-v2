import "server-only";
import { dbConnect } from "@/lib/db";
import { MailSettingsModel } from "@/server/db/models";
import { decryptSecret, encryptSecret } from "./crypto";
import type { MailProfile, SmtpSecurity, SmtpSettingsView, SmtpSource, SmtpStatus } from "./smtp-types";

/** Database key of each profile's row. "smtp" predates profiles, so general keeps it. */
const KEYS: Record<MailProfile, string> = { general: "smtp", internship: "smtp:internship" };

/** Fully resolved SMTP settings, password included. Server-only; never send to the client. */
export type SmtpConfig = {
  /** Which settings these are: a profile saved in the admin panel, or env. */
  source: "admin" | "env";
  /** The profile whose saved settings these are ("general" for env). */
  profile: MailProfile;
  host: string;
  port: number;
  security: SmtpSecurity;
  /** Refuse to send if the server doesn't offer STARTTLS. On for admin-saved settings. */
  requireTls: boolean;
  username: string;
  password: string;
  /** Ready-to-use From header, e.g. `Fillip Technologies <hello@x.com>`. */
  from: string;
  replyTo: string | null;
  /** Internship only: inbox for new-registration notifications. */
  notifyEmail: string | null;
  sendDelaySeconds: number;
  dailyLimit: number;
};

export const DEFAULT_SEND_DELAY_SECONDS = 2;
export const DEFAULT_DAILY_LIMIT = 450;

/** `Name <email>` with quotes around a name that contains special characters. */
export function formatFrom(name: string, email: string): string {
  const n = name.trim();
  if (!n) return email;
  const safe = /[",<>@;:()[\]\\]/.test(n) ? `"${n.replace(/["\\]/g, "")}"` : n;
  return `${safe} <${email}>`;
}

/* ------------------------------------------------------------------ env -- */

const env = (...names: string[]) => {
  for (const n of names) {
    const v = process.env[n]?.trim();
    if (v) return v;
  }
  return "";
};

/**
 * Settings from .env / .env.local: SMTP_* (or the older MAIL_* names). Used
 * when nothing is saved in the admin panel.
 */
export function readEnvSmtpConfig(defaultFromName: string): SmtpConfig | null {
  const host = env("SMTP_HOST", "MAIL_HOST");
  const username = env("SMTP_USER", "MAIL_USERNAME");
  const password = process.env.SMTP_PASS || process.env.MAIL_PASSWORD || "";
  if (!host || !username || !password) return null;

  const port = Number(env("SMTP_PORT", "MAIL_PORT") || 587);
  const ssl = port === 465 || env("MAIL_ENCRYPTION").toLowerCase() === "ssl";
  return {
    source: "env",
    profile: "general",
    host,
    port,
    security: ssl ? "ssl" : "starttls",
    requireTls: false, // keep the behaviour the env setup always had
    username,
    password,
    from: env("SMTP_FROM", "MAIL_FROM_ADDRESS") || formatFrom(defaultFromName, username),
    replyTo: null,
    notifyEmail: null,
    sendDelaySeconds: DEFAULT_SEND_DELAY_SECONDS,
    dailyLimit: DEFAULT_DAILY_LIMIT,
  };
}

const envSummaryOf = (cfg: SmtpConfig | null) => (cfg ? `${cfg.host}:${cfg.port} as ${cfg.username}` : null);

/* ---------------------------------------------------------------- admin -- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toView(d: any): SmtpSettingsView {
  return {
    host: d.host,
    port: d.port,
    security: d.security,
    username: d.username,
    hasPassword: Boolean(d.password_enc),
    fromName: d.from_name ?? "",
    fromEmail: d.from_email ?? "",
    replyTo: d.reply_to ?? "",
    notifyEmail: d.notify_email ?? "",
    sendDelaySeconds: d.send_delay_seconds ?? DEFAULT_SEND_DELAY_SECONDS,
    dailyLimit: d.daily_limit ?? DEFAULT_DAILY_LIMIT,
  };
}

async function findRow(profile: MailProfile) {
  await dbConnect();
  return MailSettingsModel.findOne({ key: KEYS[profile] }).lean();
}

/**
 * One profile's saved settings, or null if none are saved or the stored
 * password can't be decrypted (then the caller falls back).
 */
export async function readAdminSmtpConfig(profile: MailProfile, defaultFromName: string): Promise<SmtpConfig | null> {
  const d = await findRow(profile);
  if (!d) return null;
  const password = decryptSecret(d.password_enc);
  if (password === null) {
    console.warn(`[mail] Saved ${profile} SMTP password can't be decrypted (SESSION_SECRET changed?). Falling back.`);
    return null;
  }
  const v = toView(d);
  return {
    source: "admin",
    profile,
    host: v.host,
    port: v.port,
    security: v.security,
    requireTls: v.security === "starttls",
    username: v.username,
    password,
    from: formatFrom(v.fromName || defaultFromName, v.fromEmail || v.username),
    replyTo: v.replyTo || null,
    notifyEmail: v.notifyEmail || null,
    sendDelaySeconds: v.sendDelaySeconds,
    dailyLimit: v.dailyLimit,
  };
}

/** A profile's saved settings for the admin form, plus the stored password (decrypted) for re-use when the form leaves it blank. */
export async function getSavedSmtpSettings(
  profile: MailProfile
): Promise<{ view: SmtpSettingsView; password: string | null } | null> {
  const d = await findRow(profile);
  if (!d) return null;
  return { view: toView(d), password: decryptSecret(d.password_enc) };
}

export type SmtpSettingsInput = Omit<SmtpSettingsView, "hasPassword"> & { password: string };

export async function saveSmtpSettingsRow(profile: MailProfile, input: SmtpSettingsInput, updatedBy: string): Promise<void> {
  await dbConnect();
  await MailSettingsModel.updateOne(
    { key: KEYS[profile] },
    {
      $set: {
        host: input.host,
        port: input.port,
        security: input.security,
        username: input.username,
        password_enc: encryptSecret(input.password),
        from_name: input.fromName,
        from_email: input.fromEmail,
        reply_to: input.replyTo,
        notify_email: profile === "internship" ? input.notifyEmail : "",
        send_delay_seconds: input.sendDelaySeconds,
        daily_limit: input.dailyLimit,
        updated_by: updatedBy,
        updated_at: new Date(),
      },
    },
    { upsert: true }
  );
}

export async function deleteSmtpSettingsRow(profile: MailProfile): Promise<void> {
  await dbConnect();
  await MailSettingsModel.deleteOne({ key: KEYS[profile] });
}

/** Everything the admin page shows for one profile. */
export async function getSmtpStatus(profile: MailProfile, defaultFromName: string): Promise<SmtpStatus> {
  const envSummary = envSummaryOf(readEnvSmtpConfig(defaultFromName));
  const usable = (d: { password_enc: string } | null) => Boolean(d && decryptSecret(d.password_enc) !== null);

  const d = await findRow(profile);
  const passwordUnreadable = Boolean(d && !usable(d));

  let source: SmtpSource;
  let generalSummary: string | null = null;
  if (usable(d)) {
    source = "admin";
  } else if (profile === "internship") {
    const general = await findRow("general");
    if (usable(general)) {
      source = "general";
      generalSummary = `${general!.host}:${general!.port} as ${general!.username}`;
    } else {
      source = envSummary ? "env" : "none";
    }
  } else {
    source = envSummary ? "env" : "none";
  }

  return {
    profile,
    source,
    generalSummary,
    envSummary,
    saved: d ? toView(d) : null,
    savedAt: d?.updated_at ? new Date(d.updated_at).toISOString() : null,
    savedBy: d?.updated_by ?? null,
    passwordUnreadable,
  };
}

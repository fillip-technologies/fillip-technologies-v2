import "server-only";
import nodemailer, { type SendMailOptions, type SentMessageInfo, type Transporter } from "nodemailer";
import { COMPANY } from "@/data/pricing";
import { readAdminSmtpConfig, readEnvSmtpConfig, type SmtpConfig } from "./smtp-settings";
import type { MailProfile } from "./smtp-types";

/**
 * The one place the app gets an SMTP connection. Every mailer (leads, quotes,
 * internships, admin mail, password reset) goes through here.
 *
 * Mail profiles: "general" for everything, "internship" for internship
 * emails. A profile uses its own settings saved in Admin → SMTP Settings;
 * internship falls back to general, and general falls back to SMTP_* in env.
 * The resolved config is cached for a short time so each email doesn't hit
 * the database, and the cache is cleared whenever the admin saves.
 */

const CONFIG_TTL_MS = 30_000;

type Cache = {
  config: Partial<Record<MailProfile, { value: SmtpConfig | null; at: number }>>;
  transporters: Map<string, Transporter>;
};
const g = globalThis as unknown as { __smtp?: Cache };
const cache: Cache = (g.__smtp ??= { config: {}, transporters: new Map() });

export const SMTP_NOT_CONFIGURED =
  "SMTP is not configured. Set it up in Admin → SMTP Settings (or set SMTP_HOST, SMTP_USER, SMTP_PASS in .env).";

/** Clear cached settings: call after the admin saves or removes them. */
export function invalidateSmtpCache(): void {
  cache.config = {};
}

async function resolveConfig(profile: MailProfile): Promise<SmtpConfig | null> {
  const hit = cache.config[profile];
  if (hit && Date.now() - hit.at < CONFIG_TTL_MS) return hit.value;

  let value: SmtpConfig | null = null;
  try {
    if (profile === "internship") value = await readAdminSmtpConfig("internship", COMPANY.name);
    value ??= await readAdminSmtpConfig("general", COMPANY.name);
  } catch (err) {
    // A database hiccup must not stop lead/quote mail: use env instead.
    console.warn("[mail] Could not read SMTP settings from the database; using env.", err);
  }
  value ??= readEnvSmtpConfig(COMPANY.name);
  cache.config[profile] = { value, at: Date.now() };
  return value;
}

/** A fresh nodemailer transport for these settings (not cached). */
export function createSmtpTransport(cfg: Pick<SmtpConfig, "host" | "port" | "security" | "requireTls" | "username" | "password">): Transporter {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.security === "ssl",
    requireTLS: cfg.security === "starttls" && cfg.requireTls,
    // "none": plain connection to a local test server (only allowed for localhost, see smtp-schema).
    ignoreTLS: cfg.security === "none",
    auth: { user: cfg.username, pass: cfg.password },
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
}

const connKey = (c: SmtpConfig) => JSON.stringify([c.host, c.port, c.security, c.requireTls, c.username, c.password]);

/** One transport per distinct account, shared by the profiles that use it. Stale ones are closed. */
function transporterFor(cfg: SmtpConfig): Transporter {
  const key = connKey(cfg);
  const existing = cache.transporters.get(key);
  if (existing) return existing;

  const live = new Set(Object.values(cache.config).flatMap((c) => (c?.value ? [connKey(c.value)] : [])));
  for (const [k, t] of cache.transporters) {
    if (!live.has(k)) {
      t.close();
      cache.transporters.delete(k);
    }
  }
  const t = createSmtpTransport(cfg);
  cache.transporters.set(key, t);
  return t;
}

export type Mailer = {
  /** The From header in use, e.g. `Fillip Technologies <hello@x.com>`. */
  from: string;
  source: SmtpConfig["source"];
  /** The profile whose settings are in use: "internship" only when that account is set up. */
  profile: MailProfile;
  /** Internship only: inbox for new-registration notifications, if set. */
  notifyEmail: string | null;
  /** Bulk sending limits from the settings (used by batch / bulk sends). */
  sendDelaySeconds: number;
  dailyLimit: number;
  /** Send one email. `from` and `replyTo` default to the configured values. */
  send(options: SendMailOptions): Promise<SentMessageInfo>;
};

/** The mailer for a profile, or null when SMTP isn't configured anywhere. */
export async function getMailer(profile: MailProfile = "general"): Promise<Mailer | null> {
  const cfg = await resolveConfig(profile);
  if (!cfg) return null;
  const transporter = transporterFor(cfg);
  return {
    from: cfg.from,
    source: cfg.source,
    profile: cfg.profile,
    notifyEmail: cfg.notifyEmail,
    sendDelaySeconds: cfg.sendDelaySeconds,
    dailyLimit: cfg.dailyLimit,
    send: (options) =>
      transporter.sendMail({
        ...options,
        from: options.from ?? cfg.from,
        replyTo: options.replyTo ?? cfg.replyTo ?? undefined,
      }),
  };
}

/** Like getMailer, but throws a readable error when SMTP isn't configured. */
export async function requireMailer(profile: MailProfile = "general"): Promise<Mailer> {
  const mailer = await getMailer(profile);
  if (!mailer) throw new Error(SMTP_NOT_CONFIGURED);
  return mailer;
}

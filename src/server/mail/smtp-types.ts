// Plain module (NOT "server-only" / "use server"): shared by the SMTP settings
// form (client) and the server code.

export const SMTP_SECURITY = ["starttls", "ssl", "none"] as const;
export type SmtpSecurity = (typeof SMTP_SECURITY)[number];

export const SMTP_SECURITY_LABELS: Record<SmtpSecurity, string> = {
  starttls: "STARTTLS (usually port 587)",
  ssl: "SSL/TLS (usually port 465)",
  none: "None (local test server only)",
};

/** Hosts allowed with security "none": a mail catcher on this machine (e.g. Mailpit), never a real server. */
export const LOCAL_SMTP_HOSTS = ["localhost", "127.0.0.1", "::1"] as const;

/**
 * Mail profiles. Internship emails (receipts, batch/rejection updates, team
 * notification, bulk mail) use their own account; when it isn't set up they
 * fall back to the general one.
 */
export const MAIL_PROFILES = ["general", "internship"] as const;
export type MailProfile = (typeof MAIL_PROFILES)[number];

export const MAIL_PROFILE_LABELS: Record<MailProfile, string> = {
  general: "General",
  internship: "Internship",
};

/**
 * Where a profile's active settings come from: its own saved settings, the
 * general profile (internship only), the .env settings, or nowhere.
 */
export type SmtpSource = "admin" | "general" | "env" | "none";

/**
 * What the admin form receives. Never includes the password itself, only
 * whether one is saved.
 */
export type SmtpSettingsView = {
  host: string;
  port: number;
  security: SmtpSecurity;
  username: string;
  hasPassword: boolean;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  /** Internship only: inbox for new-registration notifications ("" = company inbox). */
  notifyEmail: string;
  sendDelaySeconds: number;
  dailyLimit: number;
};

export type SmtpStatus = {
  profile: MailProfile;
  /** Settings this profile is sending with right now. */
  source: SmtpSource;
  /** Internship only: summary of the general settings it falls back to. */
  generalSummary: string | null;
  /** Summary of the env fallback, e.g. "smtp.gmail.com:587 as user@x" (no password). */
  envSummary: string | null;
  /** Saved admin settings, if any. */
  saved: SmtpSettingsView | null;
  savedAt: string | null;
  savedBy: string | null;
  /** True when a saved password can't be decrypted (SESSION_SECRET changed). */
  passwordUnreadable: boolean;
};

export type SmtpActionState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string[]>;
};

/** Common providers, to fill host/port/security in one click. */
export const SMTP_PRESETS = [
  { id: "gmail", label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: 587, security: "starttls" },
  { id: "hostinger", label: "Hostinger", host: "smtp.hostinger.com", port: 465, security: "ssl" },
  { id: "zoho", label: "Zoho Mail (India)", host: "smtp.zoho.in", port: 465, security: "ssl" },
  { id: "brevo", label: "Brevo", host: "smtp-relay.brevo.com", port: 587, security: "starttls" },
  { id: "ses", label: "Amazon SES (Mumbai)", host: "email-smtp.ap-south-1.amazonaws.com", port: 587, security: "starttls" },
  { id: "mailpit", label: "Local test server (Mailpit)", host: "localhost", port: 1025, security: "none" },
] as const satisfies readonly { id: string; label: string; host: string; port: number; security: SmtpSecurity }[];

"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, AlertTriangle, Send, Save, Trash2 } from "lucide-react";
import { removeSmtpSettingsAction, saveSmtpSettingsAction, sendSmtpTestAction } from "@/server/mail/smtp-actions";
import {
  SMTP_PRESETS,
  SMTP_SECURITY,
  SMTP_SECURITY_LABELS,
  type SmtpActionState,
  type SmtpSecurity,
  type SmtpStatus,
} from "@/server/mail/smtp-types";

const input =
  "mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-heading outline-none focus:border-primary";
const card = "rounded-xl border border-border bg-card p-5";

type Form = {
  host: string;
  port: string;
  security: SmtpSecurity;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  notifyEmail: string;
  sendDelaySeconds: string;
  dailyLimit: string;
};

export default function SmtpSettingsForm({
  status,
  defaultFromName,
  companyInbox,
  adminEmail,
}: {
  status: SmtpStatus;
  defaultFromName: string;
  companyInbox: string;
  adminEmail: string;
}) {
  const { profile } = status;
  const isInternship = profile === "internship";
  const s = status.saved;
  const [form, setForm] = useState<Form>({
    host: s?.host ?? "",
    port: String(s?.port ?? 587),
    security: s?.security ?? "starttls",
    username: s?.username ?? "",
    password: "",
    fromName: s?.fromName ?? "",
    fromEmail: s?.fromEmail ?? "",
    replyTo: s?.replyTo ?? "",
    notifyEmail: s?.notifyEmail ?? "",
    sendDelaySeconds: String(s?.sendDelaySeconds ?? 2),
    dailyLimit: String(s?.dailyLimit ?? 450),
  });
  const [testTo, setTestTo] = useState(adminEmail);
  const [result, setResult] = useState<SmtpActionState | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"save" | "test" | "remove" | null>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const err = (k: string) => result?.errors?.[k]?.[0];
  const passwordSaved = Boolean(s?.hasPassword && !status.passwordUnreadable);

  const run = (kind: "save" | "test" | "remove", fn: () => Promise<SmtpActionState>) => {
    setResult(null);
    setBusy(kind);
    start(async () => {
      const res = await fn();
      setResult(res);
      setBusy(null);
      if (res.ok && kind === "save") set("password", "");
    });
  };

  const applyPreset = (id: string) => {
    const p = SMTP_PRESETS.find((x) => x.id === id);
    if (p) setForm((f) => ({ ...f, host: p.host, port: String(p.port), security: p.security }));
  };

  const field = (label: string, k: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <label className="block text-sm text-heading">
      {label}
      <input value={form[k]} onChange={(e) => set(k, e.target.value as never)} className={input} {...props} />
      {hint ? <span className="mt-1 block text-xs text-muted-foreground">{hint}</span> : null}
      {err(k) ? <span className="mt-1 block text-xs text-red-500">{err(k)}</span> : null}
    </label>
  );

  return (
    <div className="space-y-5">
      <StatusBanner status={status} />
      {isInternship && !s ? (
        <p className="text-sm text-muted-foreground">
          Fill in the form and save to give internship emails their own account, for example
          internship@yourdomain.
        </p>
      ) : null}

      <div className={card}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-heading">Server</h2>
          <select
            defaultValue=""
            onChange={(e) => {
              applyPreset(e.target.value);
              e.target.value = "";
            }}
            className="h-9 rounded-lg border border-border bg-card px-2 text-sm text-heading"
            aria-label="Fill from a provider"
          >
            <option value="">Fill from a provider…</option>
            {SMTP_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
          {field("Host", "host", { placeholder: "smtp.gmail.com", autoComplete: "off" })}
          {field("Port", "port", { inputMode: "numeric" })}
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm text-heading">Security</legend>
          <div className="mt-1 flex flex-wrap gap-4">
            {SMTP_SECURITY.map((sec) => (
              <label key={sec} className="flex items-center gap-2 text-sm text-body">
                <input
                  type="radio"
                  name="security"
                  checked={form.security === sec}
                  onChange={() => set("security", sec)}
                  className="accent-primary"
                />
                {SMTP_SECURITY_LABELS[sec]}
              </label>
            ))}
          </div>
          {err("security") ? <span className="mt-1 block text-xs text-red-500">{err("security")}</span> : null}
        </fieldset>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {field("Username", "username", { placeholder: "you@yourdomain.com", autoComplete: "off" })}
          {field(
            "Password",
            "password",
            {
              type: "password",
              autoComplete: "new-password",
              placeholder: passwordSaved ? "•••••••• (saved, leave blank to keep)" : "",
            },
            "For Gmail use an App Password, not your normal password."
          )}
        </div>
      </div>

      <div className={card}>
        <h2 className="mb-4 font-semibold text-heading">Sender</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("From name", "fromName", { placeholder: defaultFromName }, `Blank uses “${defaultFromName}”.`)}
          {field(
            "From email",
            "fromEmail",
            { type: "email", placeholder: form.username || "hello@yourdomain.com" },
            "Blank uses the username. Most providers only allow addresses you own."
          )}
        </div>
        <div className="mt-4">
          {field(
            "Default Reply-To",
            "replyTo",
            { type: "email" },
            isInternship
              ? "Optional. Where students’ replies go. Blank means replies go to the From email."
              : "Optional. Used when an email doesn’t set its own reply address."
          )}
        </div>
        {isInternship ? (
          <div className="mt-4">
            {field(
              "Team inbox for new registrations",
              "notifyEmail",
              { type: "email", placeholder: companyInbox },
              `Optional. Gets the “New internship registration” email. Blank uses the company inbox${companyInbox ? ` (${companyInbox})` : ""}.`
            )}
          </div>
        ) : null}
      </div>

      <div className={card}>
        <h2 className="font-semibold text-heading">Bulk sending limits</h2>
        <p className="mb-4 mt-1 text-xs text-muted-foreground">
          Used when sending to many students at once (certificate mail) so your provider doesn’t block the account. Personal Gmail allows about 500 emails
          a day; Google Workspace about 2,000.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("Seconds between emails", "sendDelaySeconds", { inputMode: "decimal" })}
          {field("Daily limit", "dailyLimit", { inputMode: "numeric" }, "0 means no limit.")}
        </div>
      </div>

      <div className={card}>
        <h2 className="mb-3 font-semibold text-heading">Test</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[16rem] flex-1 text-sm text-heading">
            Send a test email to
            <input type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} className={input} />
            {err("testTo") ? <span className="mt-1 block text-xs text-red-500">{err("testTo")}</span> : null}
          </label>
          <button
            type="button"
            disabled={pending}
            onClick={() => run("test", () => sendSmtpTestAction(profile, form, testTo))}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-heading hover:bg-muted disabled:opacity-60"
          >
            <Send size={15} aria-hidden="true" />
            {busy === "test" ? "Sending…" : "Send test"}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Uses the values in this form, even before you save.</p>
      </div>

      {result?.message ? (
        <p role="status" className={`text-sm ${result.ok ? "text-green-600" : "text-red-500"}`}>
          {result.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => run("save", () => saveSmtpSettingsAction(profile, form))}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          <Save size={16} aria-hidden="true" />
          {busy === "save" ? "Checking connection…" : "Save settings"}
        </button>

        {s ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (
                confirm(
                  isInternship
                    ? "Remove the Internship mail account? Internship emails will use the General settings."
                    : "Remove the saved SMTP settings? The site will go back to the settings in .env (if any)."
                )
              ) {
                run("remove", () => removeSmtpSettingsAction(profile));
              }
            }}
            className="inline-flex items-center gap-1.5 text-sm text-rose-600 hover:underline disabled:opacity-60"
          >
            <Trash2 size={14} aria-hidden="true" />
            {busy === "remove" ? "Removing…" : isInternship ? "Remove Internship account" : "Remove saved settings"}
          </button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">Saving checks the connection first. Nothing is saved if the server rejects it.</p>
    </div>
  );
}

function StatusBanner({ status }: { status: SmtpStatus }) {
  const when = status.savedAt
    ? new Date(status.savedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })
    : null;
  const internship = status.profile === "internship";
  const fallback = status.generalSummary
    ? `the General settings (${status.generalSummary})`
    : status.envSummary
      ? `the .env settings (${status.envSummary})`
      : "no SMTP at all";

  if (status.passwordUnreadable) {
    return (
      <Banner tone="warn">
        The saved password can’t be read (SESSION_SECRET was probably changed), so{" "}
        {internship ? "internship emails are" : "the site is"} using {fallback}. Enter the password again and save.
      </Banner>
    );
  }
  if (status.source === "admin") {
    return (
      <Banner tone="ok">
        {internship ? "Internship emails use their own account below" : "Using the settings below"}
        {when ? `, saved ${when}` : ""}
        {status.savedBy ? ` by ${status.savedBy}` : ""}.
        {!internship && status.envSummary ? " They override the .env settings." : ""}
      </Banner>
    );
  }
  if (internship && status.source !== "none") {
    return <Banner tone="ok">No separate account yet: internship emails go out using {fallback}.</Banner>;
  }
  if (status.source === "env") {
    return (
      <Banner tone="ok">
        Using the settings from .env ({status.envSummary}). Save settings here to override them without a redeploy.
      </Banner>
    );
  }
  return <Banner tone="warn">SMTP isn’t configured, so the site can’t send any email. Fill in the form below and save.</Banner>;
}

function Banner({ tone, children }: { tone: "ok" | "warn"; children: React.ReactNode }) {
  const Icon = tone === "ok" ? CheckCircle2 : AlertTriangle;
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
        tone === "ok" ? "border-green-600/30 bg-green-600/5 text-body" : "border-amber-500/40 bg-amber-500/10 text-body"
      }`}
    >
      <Icon size={16} className={`mt-0.5 shrink-0 ${tone === "ok" ? "text-green-600" : "text-amber-600"}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

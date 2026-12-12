"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { LEAD_PENDING_KEY } from "@/data/ad-landing/settings";
import type { AdServiceContent } from "@/data/ad-landing/types";
import { useAdPreview } from "./preview";

type Props = {
  /** "full" adds an "Anything else?" message box; "short" leaves it out. */
  variant: "full" | "short";
  service: string;
  pageVariant: string;
  form: AdServiceContent["form"];
};

const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
] as const;

/** UTM values and ad click ids from the current URL, plus where the visitor
 * came from. Ad platforms append these to the landing URL. */
function readAttribution(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = params.get(key);
    if (value) out[key] = value.slice(0, 500);
  }
  out.landing_url = window.location.href.slice(0, 1000);
  if (document.referrer) out.referrer = document.referrer.slice(0, 1000);
  return out;
}

const PHONE_RE = /^\+?\d{10,15}$/;
const isPhone = (value: string) => PHONE_RE.test(value.replace(/[\s()-]/g, ""));

const EMPTY = {
  name: "",
  phone: "",
  whatsapp: "",
  email: "",
  company: "",
  city: "",
  need: "",
  message: "",
  website: "",
};

export default function AdLeadForm({ variant, service, pageVariant, form }: Props) {
  const router = useRouter();
  const preview = useAdPreview();
  const [values, setValues] = useState(EMPTY);
  // Most visitors use WhatsApp on the number they call from, so the WhatsApp
  // field copies the phone number until they untick this.
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const full = variant === "full";

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const validate = () => {
    const next: Record<string, string> = {};
    if (values.name.trim().length < 2) next.name = "Please enter your name";
    if (!isPhone(values.phone)) next.phone = "Please enter a valid phone number";
    if (!sameWhatsapp && values.whatsapp.trim() && !isPhone(values.whatsapp)) {
      next.whatsapp = "Please enter a valid WhatsApp number";
    }
    if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = "Please enter a valid email";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !validate()) return;
    if (preview) {
      setSubmitError("Preview only: the form doesn't send here. Test it on the live URL.");
      return;
    }
    setSubmitError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/lp-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          whatsapp: sameWhatsapp ? values.phone : values.whatsapp,
          page: { service, variant: pageVariant },
          attribution: readAttribution(),
        }),
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);

      // The thank-you page fires the Google Ads / Meta conversion only when it
      // finds this flag, so refreshing it doesn't count a second lead.
      try {
        sessionStorage.setItem(
          LEAD_PENDING_KEY,
          JSON.stringify({ service, page: `/lp/${service}/${pageVariant}` })
        );
      } catch {
        // Storage blocked (private mode): the lead is saved, only the
        // conversion ping is lost.
      }
      router.push(`/lp/thank-you?service=${encodeURIComponent(service)}`);
    } catch (err) {
      console.error("Ad lead form submit failed:", err);
      setSubmitError("Something went wrong. Please try again, or call / WhatsApp us directly.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {/* Two columns once the form's own box is wide enough (a container query,
          so it also works in the narrow hero card). */}
      <div className="@container">
        <div className="grid gap-4 @sm:grid-cols-2">
          <Field label="Your name" required error={errors.name}>
            <input
              type="text"
              name="name"
              autoComplete="name"
              maxLength={120}
              value={values.name}
              onChange={(e) => set("name")(e.target.value)}
              placeholder="Full name"
              className={inputClass(errors.name)}
            />
          </Field>

          <Field label="Phone number" required error={errors.phone}>
            <input
              type="tel"
              name="phone"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              value={values.phone}
              onChange={(e) => set("phone")(e.target.value)}
              placeholder="10-digit mobile number"
              className={inputClass(errors.phone)}
            />
          </Field>

          <div>
            <Field label="WhatsApp number" error={errors.whatsapp}>
              <input
                type="tel"
                name="whatsapp"
                inputMode="tel"
                maxLength={20}
                value={sameWhatsapp ? values.phone : values.whatsapp}
                onChange={(e) => set("whatsapp")(e.target.value)}
                disabled={sameWhatsapp}
                placeholder={sameWhatsapp ? "Same as phone" : "WhatsApp number"}
                className={`${inputClass(errors.whatsapp)} disabled:cursor-not-allowed disabled:text-slate-500`}
              />
            </Field>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={sameWhatsapp}
                onChange={(e) => {
                  setSameWhatsapp(e.target.checked);
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.whatsapp;
                    return next;
                  });
                }}
                className="size-4 cursor-pointer accent-lp-primary"
              />
              Same as phone number
            </label>
          </div>

          <Field label="Email" error={errors.email}>
            <input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={200}
              value={values.email}
              onChange={(e) => set("email")(e.target.value)}
              placeholder="you@company.com"
              className={inputClass(errors.email)}
            />
          </Field>

          <Field label="Company name">
            <input
              type="text"
              name="company"
              autoComplete="organization"
              maxLength={120}
              value={values.company}
              onChange={(e) => set("company")(e.target.value)}
              placeholder="Your business name"
              className={inputClass()}
            />
          </Field>

          <Field label="Location">
            <input
              type="text"
              name="city"
              autoComplete="address-level2"
              maxLength={120}
              value={values.city}
              onChange={(e) => set("city")(e.target.value)}
              placeholder="City, e.g. Patna"
              className={inputClass()}
            />
          </Field>

          <div className="@sm:col-span-2">
            <Field label={form.needLabel}>
              <select
                name="need"
                value={values.need}
                onChange={(e) => set("need")(e.target.value)}
                className={`${inputClass()} ${values.need ? "" : "text-slate-400"}`}
              >
                <option value="">Select an option</option>
                {form.needOptions.map((option) => (
                  <option key={option} value={option} className="text-slate-900">
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {full && (
            <div className="@sm:col-span-2">
              <Field label="Anything else?">
                <textarea
                  name="message"
                  rows={3}
                  maxLength={2000}
                  value={values.message}
                  onChange={(e) => set("message")(e.target.value)}
                  placeholder="Your business, goals, timeline…"
                  className={`${inputClass()} h-auto resize-none py-3`}
                />
              </Field>
            </div>
          )}
        </div>
      </div>

      {/* Honeypot: off-screen for people, filled in by form-spamming bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(e) => set("website")(e.target.value)}
          />
        </label>
      </div>

      {submitError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-lp-primary to-lp-primary-dark px-6 py-4 text-base font-bold text-white shadow-[0_18px_40px_-14px_var(--lp-primary)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_48px_-12px_var(--lp-primary)] disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0"
      >
        {loading ? "Sending…" : form.submitLabel}
        {!loading && <ArrowRight className="size-5" aria-hidden="true" />}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
        <Lock className="size-3.5" aria-hidden="true" />
        Your details are safe with us. No spam.
      </p>
    </form>
  );
}

function inputClass(error?: string) {
  return `h-12 w-full rounded-xl border bg-slate-50/70 px-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-lp-primary focus:bg-white focus:ring-4 focus:ring-lp-primary/15 ${
    error ? "border-red-400" : "border-slate-200"
  }`;
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  /** Marks the field with a red asterisk. Every other field is optional. */
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
        {required && (
          <span className="text-red-500" aria-hidden="true">
            {" "}*
          </span>
        )}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-red-500">{error}</span>}
    </label>
  );
}

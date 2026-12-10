"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { saveAdSettings } from "@/server/ad-landing/actions";
import { AD_LEAD_EVENT, type AdSettings } from "@/data/ad-landing/settings";

export default function AdSettingsForm({ initial, saved }: { initial: AdSettings; saved: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState<AdSettings>(initial);
  const [base, setBase] = useState<AdSettings>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(form) !== JSON.stringify(base);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (key: keyof AdSettings) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  // With GTM on, tags set here too would count every lead twice if GTM also
  // has them.
  const direct = [
    form.ga4Id && "GA4",
    form.googleAdsId && "Google Ads",
    form.metaPixelId && "Meta Pixel",
  ].filter(Boolean) as string[];
  const doubleRisk = Boolean(form.gtmId.trim()) && direct.length > 0;

  const save = () => {
    setMsg(null);
    startTransition(async () => {
      const res = await saveAdSettings(form);
      setMsg({ ok: res.ok, text: res.message });
      if (res.ok) {
        setBase(form);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-8">
      {!saved ? (
        <p className="rounded-lg border border-border bg-card/40 px-4 py-3 text-sm text-body">
          These are the starting values from the code. Saving this page makes them yours to change.
        </p>
      ) : null}

      <Group title="Google Tag Manager">
        <Field
          label="GTM container ID"
          placeholder="GTM-ABC1234"
          value={form.gtmId}
          onChange={set("gtmId")}
          hint="Leave empty to turn GTM off on the ad pages."
        />
        <div className="rounded-lg border border-border bg-card/40 p-4 text-sm text-body">
          <p className="font-medium text-heading">Tracking leads in GTM</p>
          <p className="mt-1">
            After every enquiry, the thank-you page sends this event to GTM (once per enquiry, not
            on refresh):
          </p>
          <p className="mt-2">
            <code className="rounded bg-white px-1.5 py-0.5 text-heading">event: {AD_LEAD_EVENT}</code>{" "}
            with <code className="rounded bg-white px-1.5 py-0.5">ad_service</code> and{" "}
            <code className="rounded bg-white px-1.5 py-0.5">ad_page</code>
          </p>
          <p className="mt-2">
            In GTM, make a trigger of type <strong>Custom Event</strong> with event name{" "}
            <strong>{AD_LEAD_EVENT}</strong>, and fire your Google Ads conversion and Meta Lead tags on it.
          </p>
        </div>
      </Group>

      <Group title="Tags without GTM">
        <p className="-mt-2 text-xs text-muted-foreground">
          Fill these only for tags that are <strong>not</strong> set up inside GTM.
        </p>
        {doubleRisk ? (
          <p className="flex gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              GTM is on and {direct.join(", ")} {direct.length > 1 ? "are" : "is"} also set here. If
              GTM has the same tag, every visit and lead is counted twice. Keep each tag in one place
              only: in GTM, or here.
            </span>
          </p>
        ) : null}
        <Field
          label="GA4 measurement ID"
          placeholder="G-ABC123XYZ"
          value={form.ga4Id}
          onChange={set("ga4Id")}
          hint="The website's GA4 is G-PLLBQ2B299. Sends page views and a generate_lead event."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Google Ads ID"
            placeholder="AW-123456789"
            value={form.googleAdsId}
            onChange={set("googleAdsId")}
          />
          <Field
            label="Google Ads conversion label"
            placeholder="AbC-D_efG-h12"
            value={form.googleAdsLeadLabel}
            onChange={set("googleAdsLeadLabel")}
            hint="From the “Lead” conversion action in Google Ads."
          />
        </div>
        <Field
          label="Meta Pixel ID"
          placeholder="1234567890123456"
          value={form.metaPixelId}
          onChange={set("metaPixelId")}
          hint="Sends page views and a Lead event after each enquiry."
        />
      </Group>

      <Group title="Phone and WhatsApp">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Phone number"
            placeholder="+91 72579 30444"
            value={form.phone}
            onChange={set("phone")}
            hint="Shown on the page and used by every Call button. Include the country code."
          />
          <Field
            label="WhatsApp number"
            placeholder="Same as the phone number"
            value={form.whatsapp}
            onChange={set("whatsapp")}
            hint="Used by every WhatsApp button. Empty: the phone number."
          />
        </div>
      </Group>

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-border bg-surface/95 px-1 py-4 backdrop-blur">
        <button
          type="button"
          onClick={save}
          disabled={pending || (!dirty && saved)}
          className="rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground transition-opacity disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save settings"}
        </button>
        <p role="status" className="text-sm">
          {msg ? (
            <span className={msg.ok ? "text-green-600" : "text-red-500"}>{msg.text}</span>
          ) : dirty ? (
            <span className="text-amber-600">Unsaved changes</span>
          ) : null}
        </p>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-heading outline-none placeholder:text-slate-400 focus:border-primary";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h2 className="border-b border-border pb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({
  label,
  hint,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  placeholder?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-body">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className={inputCls}
      />
      {hint ? <span className="mt-1 block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

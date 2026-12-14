"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Eye, ImagePlus, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { saveAdPage } from "@/server/ad-landing/actions";
import {
  AD_DESIGN_INFO,
  AD_MOCKUP_LABELS,
  AD_SECTION_KEYS,
  AD_SECTION_LABELS,
  AD_WORK_MAX_ITEMS,
  toWorkItemForm,
  type AdMockup,
  type AdPageForm,
  type AdWorkItemForm,
} from "@/data/ad-landing/page-form";
import type { AdDesignKey, AdSectionKey, AdServiceContent, AdTheme } from "@/data/ad-landing/types";

/**
 * Editor for one ad page. Every text field starts empty and shows the
 * service's default in grey: leave it empty to keep the default, type to
 * replace it on this page only.
 */
export default function AdPageEditor({
  id,
  serviceKey,
  defaults,
  initial,
}: {
  id: string;
  serviceKey: string;
  defaults: AdServiceContent;
  initial: AdPageForm;
}) {
  const router = useRouter();
  const [form, setForm] = useState<AdPageForm>(initial);
  const [saved, setSaved] = useState<AdPageForm>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof AdPageForm>(key: K, value: AdPageForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setIn =
    <G extends "hero" | "offer" | "theme" | "form" | "finalCta" | "portfolio" | "seo">(group: G) =>
    (key: keyof AdPageForm[G], value: string) =>
      setForm((f) => ({ ...f, [group]: { ...f[group], [key]: value } }));
  const hero = setIn("hero");
  const offer = setIn("offer");
  const theme = setIn("theme");
  const formText = setIn("form");
  const finalCta = setIn("finalCta");
  const portfolio = setIn("portfolio");
  const seo = setIn("seo");

  const save = () => {
    setMsg(null);
    startTransition(async () => {
      const res = await saveAdPage(id, form);
      setMsg({ ok: res.ok, text: res.message });
      if (!res.ok) return;
      const slug = res.path?.split("/").pop() ?? form.slug;
      const next = { ...form, slug };
      setForm(next);
      setSaved(next);
      router.refresh();
    });
  };

  const slugChanged = form.slug.trim() !== saved.slug;
  const defaultSections = defaults.sections[form.design];
  const missing: Partial<Record<AdSectionKey, boolean>> = {
    portfolio: !defaults.portfolio?.items.length,
    packages: !defaults.packages?.items.length,
    faq: !defaults.faq.length,
  };

  return (
    <div className="space-y-8 pb-4">
      <p className="rounded-lg border border-border bg-card/40 px-4 py-3 text-sm text-body">
        Text in grey is the <strong>{defaults.name}</strong> default. Leave a field empty to keep
        it, or type to change it on this page only.
      </p>

      {/* Page settings */}
      <Group title="Page settings">
        <Field label="Internal name" hint="Only you see this, in the admin.">
          <input value={form.label} onChange={(e) => set("label", e.target.value)} className={inputCls} />
        </Field>
        <Field
          label="URL"
          hint={
            slugChanged
              ? `After you save, the old URL /lp/${serviceKey}/${saved.slug} forwards here, so ads using it keep working.`
              : "Small letters, numbers and dashes. You can change it later: the old URL keeps working."
          }
        >
          <div className="flex items-stretch overflow-hidden rounded-md border border-border focus-within:border-primary">
            <span className="flex items-center bg-card px-3 text-sm text-muted-foreground">/lp/{serviceKey}/</span>
            <input
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              aria-label="URL name"
              className="min-w-0 flex-1 bg-background px-3 py-2 text-sm text-heading outline-none"
            />
          </div>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(AD_DESIGN_INFO) as AdDesignKey[]).map((d) => (
            <Choice
              key={d}
              name="design"
              checked={form.design === d}
              onChange={() => set("design", d)}
              title={AD_DESIGN_INFO[d].name}
              text={AD_DESIGN_INFO[d].hint}
            />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            name="status"
            checked={form.status === "live"}
            onChange={() => set("status", "live")}
            title="Live"
            text="The page shows to visitors."
          />
          <Choice
            name="status"
            checked={form.status === "paused"}
            onChange={() => set("status", "paused")}
            title="Paused"
            text={`Visitors are sent to ${defaults.fallbackUrl} instead.`}
          />
        </div>
      </Group>

      {/* Hero */}
      <Group title="Top of the page">
        <Text label="Small badge above the headline" value={form.hero.badge} placeholder={defaults.hero.badge} onChange={(v) => hero("badge", v)} />
        <Text label="Headline" value={form.hero.title} placeholder={defaults.hero.title} onChange={(v) => hero("title", v)} />
        <Text
          label="Highlighted words"
          hint="Shown right after the headline, in colour."
          value={form.hero.highlight}
          placeholder={defaults.hero.highlight}
          onChange={(v) => hero("highlight", v)}
        />
        <Text label="Sub-headline" long value={form.hero.subtitle} placeholder={defaults.hero.subtitle} onChange={(v) => hero("subtitle", v)} />
        <Text
          label="Bullet points"
          hint="One per line, up to 8."
          long
          rows={4}
          value={form.bullets}
          placeholder={defaults.hero.bullets.join("\n")}
          onChange={(v) => set("bullets", v)}
        />
        <Text label="Main button text" value={form.hero.primaryCta} placeholder={defaults.hero.primaryCta} onChange={(v) => hero("primaryCta", v)} />
      </Group>

      {/* Offer */}
      <Group title="Offer / price">
        <div className="grid gap-3 sm:grid-cols-3">
          <Choice
            name="offer"
            checked={form.offerMode === "default"}
            onChange={() => set("offerMode", "default")}
            title="Service default"
            text={defaults.offer ? `${defaults.offer.label} ${defaults.offer.price}${defaults.offer.per ?? ""}` : "This service shows no price."}
          />
          <Choice
            name="offer"
            checked={form.offerMode === "custom"}
            onChange={() => {
              // Start from the default offer, so only the changes need typing.
              const empty = Object.values(form.offer).every((v) => !v);
              setForm((f) => ({
                ...f,
                offerMode: "custom",
                offer:
                  empty && defaults.offer
                    ? {
                        label: defaults.offer.label,
                        price: defaults.offer.price,
                        regularPrice: defaults.offer.regularPrice ?? "",
                        per: defaults.offer.per ?? "",
                        badge: defaults.offer.badge ?? "",
                        note: defaults.offer.note ?? "",
                        validity: defaults.offer.validity ?? "",
                      }
                    : f.offer,
              }));
            }}
            title="Special offer"
            text="Your own price, discount and validity."
          />
          <Choice
            name="offer"
            checked={form.offerMode === "hide"}
            onChange={() => set("offerMode", "hide")}
            title="No price"
            text="Hide the price box on this page."
          />
        </div>
        {form.offerMode === "custom" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Price label" value={form.offer.label} placeholder="Starting at" onChange={(v) => offer("label", v)} />
            <Text label="Offer price *" value={form.offer.price} placeholder="₹12,999" onChange={(v) => offer("price", v)} />
            <Text label="Old price (crossed out)" value={form.offer.regularPrice} placeholder="₹16,000" onChange={(v) => offer("regularPrice", v)} />
            <Text label="After the price" value={form.offer.per} placeholder="/month" onChange={(v) => offer("per", v)} />
            <Text label="Offer badge" value={form.offer.badge} placeholder="20% OFF" onChange={(v) => offer("badge", v)} />
            <Text label="Valid till" value={form.offer.validity} placeholder="Valid till 31 Dec" onChange={(v) => offer("validity", v)} />
            <div className="sm:col-span-2">
              <Text label="Small print" value={form.offer.note} placeholder="One-time · GST extra" onChange={(v) => offer("note", v)} />
            </div>
          </div>
        ) : null}
      </Group>

      {/* Colours */}
      <Group title="Colours">
        <div className="grid gap-4 sm:grid-cols-2">
          <Colour label="Main colour" hint="Buttons, highlights, icons." k="primary" form={form} defaults={defaults.theme} onChange={theme} />
          <Colour label="Dark colour" hint="Button hover, dark areas." k="primaryDark" form={form} defaults={defaults.theme} onChange={theme} />
          <Colour label="Accent colour" hint="Price on dark areas, badges." k="accent" form={form} defaults={defaults.theme} onChange={theme} />
          <Colour label="Light tint" hint="Soft section backgrounds." k="tint" form={form} defaults={defaults.theme} onChange={theme} />
        </div>
      </Group>

      {/* Our work */}
      <Group title="Our work (images)">
        <p className="-mt-2 text-xs text-muted-foreground">
          The &ldquo;Our work&rdquo; section. Upload screenshots of real projects: wide images
          (about 1600 × 1000) work best, and the top part is shown.
        </p>
        <Text
          label="Section title"
          value={form.portfolio.title}
          placeholder={defaults.portfolio?.title ?? "Our Work"}
          onChange={(v) => portfolio("title", v)}
        />
        <Text
          label="Section text"
          long
          value={form.portfolio.subtitle}
          placeholder={defaults.portfolio?.subtitle ?? ""}
          onChange={(v) => portfolio("subtitle", v)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            name="work"
            checked={form.workMode === "default"}
            onChange={() => set("workMode", "default")}
            title="Service samples"
            text={workSummary(defaults.portfolio?.items ?? [])}
          />
          <Choice
            name="work"
            checked={form.workMode === "custom"}
            onChange={() =>
              setForm((f) => ({
                ...f,
                workMode: "custom",
                // Start from the service's samples, so only images need adding.
                workItems: f.workItems.length ? f.workItems : (defaults.portfolio?.items ?? []).map(toWorkItemForm),
              }))
            }
            title="My own samples and images"
            text={`Up to ${AD_WORK_MAX_ITEMS} samples, each with its own image.`}
          />
        </div>
        {form.workMode === "custom" ? (
          <WorkItems value={form.workItems} onChange={(v) => set("workItems", v)} />
        ) : null}
      </Group>

      {/* Form */}
      <Group title="Enquiry form">
        <Text label="Form title" value={form.form.title} placeholder={defaults.form.title} onChange={(v) => formText("title", v)} />
        <Text label="Form sub-title" value={form.form.subtitle} placeholder={defaults.form.subtitle} onChange={(v) => formText("subtitle", v)} />
        <Text label="Submit button text" value={form.form.submitLabel} placeholder={defaults.form.submitLabel} onChange={(v) => formText("submitLabel", v)} />
      </Group>

      {/* Final CTA */}
      <Group title="Last section (before the footer)">
        <Text label="Title" value={form.finalCta.title} placeholder={defaults.finalCta.title} onChange={(v) => finalCta("title", v)} />
        <Text label="Text" long value={form.finalCta.subtitle} placeholder={defaults.finalCta.subtitle} onChange={(v) => finalCta("subtitle", v)} />
        <Text label="Button text" value={form.finalCta.button} placeholder={defaults.finalCta.button} onChange={(v) => finalCta("button", v)} />
      </Group>

      {/* Sections */}
      <Group title="Sections and their order">
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            name="sections"
            checked={form.sectionsMode === "default"}
            onChange={() => set("sectionsMode", "default")}
            title={`${AD_DESIGN_INFO[form.design].name} default`}
            text={defaultSections.map((s) => AD_SECTION_LABELS[s]).join(" · ")}
          />
          <Choice
            name="sections"
            checked={form.sectionsMode === "custom"}
            onChange={() =>
              setForm((f) => ({
                ...f,
                sectionsMode: "custom",
                sections: f.sections.length ? f.sections : defaultSections,
              }))
            }
            title="Choose my own"
            text="Turn sections on or off and change their order."
          />
        </div>
        {form.sectionsMode === "custom" ? (
          <SectionPicker value={form.sections} missing={missing} onChange={(v) => set("sections", v)} />
        ) : null}
      </Group>

      {/* SEO */}
      <Group title="Browser tab and link preview">
        <p className="-mt-2 text-xs text-muted-foreground">
          Ad pages are hidden from Google search, so this only changes the browser tab and the text
          shown when the link is shared.
        </p>
        <Text label="Title" value={form.seo.title} placeholder={defaults.seo.title} onChange={(v) => seo("title", v)} />
        <Text label="Description" long value={form.seo.description} placeholder={defaults.seo.description} onChange={(v) => seo("description", v)} />
      </Group>

      {/* Save bar */}
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-border bg-surface/95 px-1 py-4 backdrop-blur">
        <button
          type="button"
          onClick={save}
          disabled={pending || !dirty}
          className="rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground transition-opacity disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <a
          href={`/admin/ad-preview/${id}`}
          target="_blank"
          rel="noopener noreferrer"
          title={dirty ? "Preview shows the saved version: save first to see your changes" : "Preview"}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2.5 text-sm font-medium text-body hover:bg-card"
        >
          <Eye size={16} aria-hidden="true" /> Preview
        </a>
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

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 block text-sm font-medium text-body">{label}</p>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function Text({
  label,
  hint,
  value,
  placeholder,
  onChange,
  long,
  rows = 2,
}: {
  label: string;
  hint?: string;
  value: string;
  placeholder?: string;
  onChange: (v: string) => void;
  long?: boolean;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-body">{label}</span>
      {long ? (
        <textarea value={value} placeholder={placeholder} rows={rows} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      )}
      {hint ? <span className="mt-1 block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function Choice({
  name,
  checked,
  onChange,
  title,
  text,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  text: string;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors ${
        checked ? "border-primary bg-primary/5" : "border-border hover:bg-card"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-0.5 size-4 accent-primary" />
      <span>
        <span className="block text-sm font-medium text-heading">{title}</span>
        <span className="block text-xs text-muted-foreground">{text}</span>
      </span>
    </label>
  );
}

function Colour({
  label,
  hint,
  k,
  form,
  defaults,
  onChange,
}: {
  label: string;
  hint: string;
  k: keyof AdTheme;
  form: AdPageForm;
  defaults: AdTheme;
  onChange: (key: keyof AdTheme, value: string) => void;
}) {
  const value = form.theme[k];
  const valid = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-body">{label}</p>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valid ? value : defaults[k]}
          onChange={(e) => onChange(k, e.target.value.toUpperCase())}
          aria-label={`${label} picker`}
          className="h-9 w-11 shrink-0 cursor-pointer rounded border border-border bg-background p-0.5"
        />
        <input
          value={value}
          placeholder={defaults[k]}
          onChange={(e) => onChange(k, e.target.value)}
          aria-label={`${label} hex value`}
          className={inputCls}
        />
        {value ? (
          <button
            type="button"
            onClick={() => onChange(k, "")}
            title="Back to the default colour"
            aria-label={`Reset ${label}`}
            className="rounded-md p-2 text-muted-foreground hover:bg-card hover:text-heading"
          >
            <RotateCcw size={15} />
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function SectionPicker({
  value,
  missing,
  onChange,
}: {
  value: AdSectionKey[];
  missing: Partial<Record<AdSectionKey, boolean>>;
  onChange: (v: AdSectionKey[]) => void;
}) {
  const off = AD_SECTION_KEYS.filter((k) => !value.includes(k));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-white">
        {value.map((key, i) => (
          <li key={key} className="flex items-center gap-2 px-3 py-2 text-sm">
            <span className="w-5 text-xs text-muted-foreground">{i + 1}</span>
            <span className="flex-1 text-heading">
              {AD_SECTION_LABELS[key]}
              {missing[key] ? (
                <span className="ml-2 text-xs text-amber-600">(this service has none, so it stays hidden)</span>
              ) : null}
            </span>
            <SmallButton title="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
              <ChevronUp size={15} />
            </SmallButton>
            <SmallButton title="Move down" onClick={() => move(i, 1)} disabled={i === value.length - 1}>
              <ChevronDown size={15} />
            </SmallButton>
            <SmallButton title="Remove" onClick={() => onChange(value.filter((k) => k !== key))}>
              <X size={15} />
            </SmallButton>
          </li>
        ))}
      </ol>
      {off.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Add:</span>
          {off.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange([...value, key])}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 text-xs text-body hover:border-primary hover:text-primary"
            >
              <Plus size={12} aria-hidden="true" /> {AD_SECTION_LABELS[key]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function workSummary(items: { image?: string }[]): string {
  if (!items.length) return "This service has no samples.";
  const withImage = items.filter((i) => i.image).length;
  return `${items.length} samples, ${withImage ? `${withImage} with images` : "drawings for now (no images yet)"}.`;
}

function WorkItems({ value, onChange }: { value: AdWorkItemForm[]; onChange: (v: AdWorkItemForm[]) => void }) {
  const update = (i: number, patch: Partial<AdWorkItemForm>) =>
    onChange(value.map((item, j) => (j === i ? { ...item, ...patch } : item)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-lg border border-border bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Sample {i + 1}</span>
            <div className="flex items-center gap-1">
              <SmallButton title="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                <ChevronUp size={15} />
              </SmallButton>
              <SmallButton title="Move down" onClick={() => move(i, 1)} disabled={i === value.length - 1}>
                <ChevronDown size={15} />
              </SmallButton>
              <SmallButton title="Remove sample" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 size={15} className="text-red-500" />
              </SmallButton>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <ImageUpload value={item.image} onChange={(image) => update(i, { image })} />
            <div className="space-y-3">
              <Text label="Title" value={item.title} placeholder="e.g. Clinic website" onChange={(title) => update(i, { title })} />
              <Text label="Tag (optional)" value={item.tag} placeholder="e.g. Healthcare" onChange={(tag) => update(i, { tag })} />
              {!item.image ? (
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-body">Without an image, show</span>
                  <select
                    value={item.mockup}
                    onChange={(e) => update(i, { mockup: e.target.value as AdMockup })}
                    className={inputCls}
                  >
                    {(Object.keys(AD_MOCKUP_LABELS) as AdMockup[]).map((m) => (
                      <option key={m} value={m}>
                        {AD_MOCKUP_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
          </div>
        </div>
      ))}
      {value.length < AD_WORK_MAX_ITEMS ? (
        <button
          type="button"
          onClick={() => onChange([...value, { title: "", tag: "", image: "", mockup: "website" }])}
          className="flex items-center gap-2 rounded-md border border-dashed border-border px-4 py-2 text-sm text-body transition-colors hover:border-primary hover:text-primary"
        >
          <Plus size={16} aria-hidden="true" /> Add sample
        </button>
      ) : null}
    </div>
  );
}

/** Uploads to Cloudinary through the admin upload API and returns the URL. */
function ImageUpload({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Upload failed.");
      onChange(String(data.url));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-md border border-border bg-card/40">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover object-top" />
        ) : (
          <span className="px-2 text-center text-xs text-muted-foreground">No image: a drawing is shown</span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-body transition-colors hover:border-primary hover:text-primary">
          <ImagePlus size={15} aria-hidden="true" />
          {uploading ? "Uploading…" : value ? "Change" : "Upload"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="text-sm text-red-500 hover:underline">
            Remove
          </button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </div>
  );
}

function SmallButton({
  title,
  onClick,
  disabled,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-card disabled:opacity-30"
    >
      {children}
    </button>
  );
}

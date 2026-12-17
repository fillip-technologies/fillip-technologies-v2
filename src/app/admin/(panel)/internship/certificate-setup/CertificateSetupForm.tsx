"use client";

import { useState, useTransition } from "react";
import { Eye } from "lucide-react";
import { saveCertificateSettingsAction } from "@/server/internship/actions";
import { TRACKS } from "@/components/internship/constants";
import {
  BODY_PLACEHOLDERS,
  CERTIFICATE_TEXT_LIMITS,
  DEFAULT_CERTIFICATE_SETTINGS,
  EMPTY_TRACK_OVERRIDE,
  type TrackCertificateOverride,
  SIGNATURE_MAX_BYTES,
  type CertificateSettings,
} from "@/server/internship/certificate-config";

const input = "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-heading outline-none focus:border-primary";

export default function CertificateSetupForm({ initial }: { initial: CertificateSettings }) {
  const [form, setForm] = useState(initial);
  const [base, setBase] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const set = <K extends keyof CertificateSettings>(k: K, v: CertificateSettings[K]) => setForm((f) => ({ ...f, [k]: v }));

  const text = (label: string, k: "title" | "preface" | "leftLabel" | "rightLabel" | "idLabel", hint?: string) => (
    <label className="block text-sm text-heading">
      {label}
      <input value={form[k]} maxLength={CERTIFICATE_TEXT_LIMITS[k]} onChange={(e) => set(k, e.target.value)} className={`${input} mt-1`} />
      {hint ? <span className="mt-1 block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );

  const setTrack = (id: string, patch: Partial<TrackCertificateOverride>) =>
    setForm((f) => ({ ...f, tracks: { ...f.tracks, [id]: { ...EMPTY_TRACK_OVERRIDE, ...f.tracks[id], ...patch } } }));

  const readSignature = (file: File | undefined, apply: (dataUrl: string) => void) => {
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type) || file.size > SIGNATURE_MAX_BYTES) {
      setMsg({ ok: false, text: "Signature must be a PNG or JPG under 400 KB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => apply(String(reader.result));
    reader.readAsDataURL(file);
  };

  const signature = (label: string, value: string, apply: (v: string) => void, emptyText = "None (blank line)") => (
    <div className="text-sm text-heading">
      {label}
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-12 max-w-[9rem] rounded border border-border bg-white object-contain" />
        ) : (
          <span className="text-xs text-muted-foreground">{emptyText}</span>
        )}
        <input type="file" accept="image/png,image/jpeg" onChange={(e) => readSignature(e.target.files?.[0], apply)} className="text-xs" />
        {value ? (
          <button type="button" onClick={() => apply("")} className="text-xs text-rose-600 hover:underline">
            Remove
          </button>
        ) : null}
      </div>
    </div>
  );

  const save = () => {
    setMsg(null);
    start(async () => {
      const res = await saveCertificateSettingsAction(form);
      setMsg({ ok: res.ok, text: res.message });
      if (res.ok) setBase(form);
    });
  };

  return (
    <div className="space-y-6">
      {text("Title", "title")}
      {text("Line above the name", "preface")}
      <label className="block text-sm text-heading">
        Certificate text
        <textarea value={form.body} rows={4} maxLength={CERTIFICATE_TEXT_LIMITS.body} onChange={(e) => set("body", e.target.value)} className={`${input} mt-1`} />
        <span className="mt-1 block text-xs text-muted-foreground">
          Placeholders: {"{programme}"} (the student&apos;s track), {"{name}"}, {"{date}"}, {"{certificateId}"}.
        </span>
      </label>
      <fieldset className="text-sm text-heading">
        <legend className="mb-1">Underline these placeholders in the text (optional)</legend>
        <div className="flex flex-wrap gap-4">
          {BODY_PLACEHOLDERS.map((p) => (
            <label key={p.key} className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.underline.includes(p.key)}
                onChange={(e) =>
                  set("underline", e.target.checked ? [...form.underline, p.key] : form.underline.filter((k) => k !== p.key))
                }
              />
              <span className={`font-mono text-xs ${form.underline.includes(p.key) ? "underline" : ""}`}>{p.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("Left line label", "leftLabel", "{date} prints the issue date.")}
        {text("Right line label", "rightLabel")}
        {signature("Default left signature image", form.leftSignature, (v) => set("leftSignature", v))}
        {signature("Default right signature image", form.rightSignature, (v) => set("rightSignature", v))}
        {text("Certificate ID label", "idLabel")}
        <label className="block text-sm text-heading">
          Accent colour
          <span className="mt-1 flex items-center gap-2">
            <input type="color" value={form.accentColor} onChange={(e) => set("accentColor", e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-border bg-card" />
            <span className="font-mono text-xs text-muted-foreground">{form.accentColor}</span>
          </span>
        </label>
      </div>
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-heading">Signatures by track</h2>
          <p className="text-xs text-muted-foreground">
            Fill in a track to use different signatures or labels for its students. Anything left empty uses the default above.
          </p>
        </div>
        {TRACKS.map((t) => {
          const o = form.tracks[t.id] ?? EMPTY_TRACK_OVERRIDE;
          return (
            <div key={t.id} className="space-y-3 rounded-xl border border-border bg-card/40 p-4">
              <p className="text-sm font-medium text-heading">{t.title}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs text-muted-foreground">
                  Left line label
                  <input value={o.leftLabel} maxLength={CERTIFICATE_TEXT_LIMITS.leftLabel} onChange={(e) => setTrack(t.id, { leftLabel: e.target.value })} placeholder={form.leftLabel} className={`${input} mt-1`} />
                </label>
                <label className="block text-xs text-muted-foreground">
                  Right line label
                  <input value={o.rightLabel} maxLength={CERTIFICATE_TEXT_LIMITS.rightLabel} onChange={(e) => setTrack(t.id, { rightLabel: e.target.value })} placeholder={form.rightLabel} className={`${input} mt-1`} />
                </label>
                {signature("Left signature image", o.leftSignature, (v) => setTrack(t.id, { leftSignature: v }), "Uses default")}
                {signature("Right signature image", o.rightSignature, (v) => setTrack(t.id, { rightSignature: v }), "Uses default")}
              </div>
              <a href={`/api/admin/internship/certificate?preview=1&track=${t.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                <Eye size={12} /> Preview this track (saved setup)
              </a>
            </div>
          );
        })}
      </div>

      <label className="flex items-center gap-2 text-sm text-heading">
        <input type="checkbox" checked={form.showMedal} onChange={(e) => set("showMedal", e.target.checked)} /> Show the gold medal
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending || !dirty} onClick={save} className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60">
          {pending ? "Saving…" : "Save setup"}
        </button>
        <button type="button" disabled={pending} onClick={() => setForm(DEFAULT_CERTIFICATE_SETTINGS)} className="h-9 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-heading hover:bg-muted">
          Reset to defaults
        </button>
        <a href="/api/admin/internship/certificate?preview=1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
          <Eye size={14} /> Preview saved setup
        </a>
        {dirty ? <span className="text-xs text-muted-foreground">Unsaved changes: save before previewing.</span> : null}
        {msg ? <span role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</span> : null}
      </div>
    </div>
  );
}

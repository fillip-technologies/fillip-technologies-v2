"use client";

import { useState, useTransition } from "react";
import { Award, Download, Eye, Pencil } from "lucide-react";
import type { Registration } from "@/server/internship/queries";
import { saveCertificateIdAction, updateRegistrationDetailsAction } from "@/server/internship/actions";
import { GENDERS, INDIAN_STATES, MODES, TRACKS } from "@/components/internship/constants";

const input =
  "h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-heading outline-none focus:border-primary";
const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium disabled:opacity-60";

/** Certificate ID input + "Generate certificate" (saves the id, then opens the PDF). */
export function CertificateSection({ reg }: { reg: Registration }) {
  const [value, setValue] = useState(reg.certificateId ?? "");
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const saved = (reg.certificateId ?? "") === value.trim();
  const pdfUrl = (mode: "view" | "download") => `/api/admin/internship/certificate?id=${reg.id}&mode=${mode}`;

  const save = () =>
    start(async () => {
      const res = await saveCertificateIdAction(reg.id, value);
      setMessage({ ok: res.ok, text: res.message });
    });

  // Builds the PDF straight from the typed ID; nothing has to be saved (use "Save ID" to keep it on the record).
  const generate = () => window.open(`${pdfUrl("view")}&cid=${encodeURIComponent(value.trim())}`, "_blank");

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Certificate</p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setMessage(null);
          }}
          maxLength={40}
          placeholder="Certificate ID, e.g. FT-CERT-0001"
          className={`${input} max-w-[16rem]`}
        />
        <button
          type="button"
          disabled={pending || saved}
          onClick={save}
          className={`${btn} border border-border bg-card text-heading hover:bg-muted`}
        >
          Save ID
        </button>
        <button
          type="button"
          disabled={!value.trim()}
          onClick={generate}
          className={`${btn} bg-primary text-primary-foreground hover:opacity-90`}
        >
          <Award size={15} /> Generate certificate
        </button>
        {reg.certificateId && saved ? (
          <>
            <a href={pdfUrl("view")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              <Eye size={14} /> View
            </a>
            <a href={pdfUrl("download")} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              <Download size={14} /> Download
            </a>
          </>
        ) : null}
      </div>
      {message ? (
        <p role="status" className={`mt-2 text-sm ${message.ok ? "text-emerald-700" : "text-rose-600"}`}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

export function EditButton({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 border border-border bg-card font-medium text-heading hover:bg-muted ${
        compact ? "rounded-md px-2 py-1 text-xs" : "h-8 rounded-lg px-3 text-sm"
      }`}
    >
      <Pencil size={compact ? 13 : 14} /> Edit
    </button>
  );
}

type Draft = {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  altPhone: string;
  email: string;
  gender: string;
  state: string;
  city: string;
  percentage: string;
  collegeName: string;
  course: string;
  batch: string;
  enrolmentNo: string;
  trackId: string;
  mode: string;
};

/** Edit the student, college and programme details of a registration. */
export function EditDetails({ reg, onDone }: { reg: Registration; onDone: () => void }) {
  const [d, setD] = useState<Draft>({
    firstName: reg.firstName,
    middleName: reg.middleName ?? "",
    lastName: reg.lastName ?? "",
    phone: reg.phone,
    altPhone: reg.altPhone ?? "",
    email: reg.email,
    gender: reg.gender,
    state: reg.state,
    city: reg.city,
    percentage: reg.percentage,
    collegeName: reg.collegeName,
    course: reg.course,
    batch: reg.batch,
    enrolmentNo: reg.enrolmentNo,
    trackId: reg.trackId,
    mode: reg.mode,
  });
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setD((p) => ({ ...p, [k]: e.target.value }));

  const field = (label: string, k: keyof Draft, extra: { maxLength?: number } = {}) => (
    <label className="block text-xs text-muted-foreground">
      {label}
      <input value={d[k]} onChange={set(k)} maxLength={extra.maxLength} className={`${input} mt-1`} />
    </label>
  );
  const select = (label: string, k: keyof Draft, options: readonly string[] | { value: string; label: string }[]) => (
    <label className="block text-xs text-muted-foreground">
      {label}
      <select value={d[k]} onChange={set(k)} className={`${input} mt-1`}>
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          return (
            <option key={v} value={v}>
              {typeof o === "string" ? o : o.label}
            </option>
          );
        })}
      </select>
    </label>
  );

  const submit = () =>
    start(async () => {
      const res = await updateRegistrationDetailsAction(reg.id, d);
      if (res.ok) onDone();
      else setError(res.message);
    });

  const group = "grid gap-3 sm:grid-cols-2";
  const title = "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground";
  return (
    <div className="space-y-5 px-5 py-4">
      <div>
        <p className={title}>Student</p>
        <div className={group}>
          {field("First name", "firstName", { maxLength: 50 })}
          {field("Middle name", "middleName", { maxLength: 50 })}
          {field("Last name", "lastName", { maxLength: 50 })}
          {field("Email", "email", { maxLength: 150 })}
          {field("Phone", "phone", { maxLength: 16 })}
          {field("Alternate phone", "altPhone", { maxLength: 16 })}
          {select("Gender", "gender", GENDERS)}
          {select("State / UT", "state", INDIAN_STATES)}
          {field("City / district", "city", { maxLength: 80 })}
          {field("Percentage / grade", "percentage", { maxLength: 6 })}
        </div>
      </div>
      <div>
        <p className={title}>College & programme</p>
        <div className={group}>
          {field("College", "collegeName", { maxLength: 150 })}
          {field("Course", "course", { maxLength: 80 })}
          {field("Batch year", "batch", { maxLength: 30 })}
          {field("Enrolment no.", "enrolmentNo", { maxLength: 60 })}
          {select("Track", "trackId", TRACKS.map((t) => ({ value: t.id, label: t.title })))}
          {select("Mode", "mode", MODES)}
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={submit} className={`${btn} bg-primary text-primary-foreground hover:opacity-90`}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <button type="button" disabled={pending} onClick={onDone} className={`${btn} border border-border bg-card text-heading hover:bg-muted`}>
          Cancel
        </button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { Check, Copy, Download, Eye, RotateCcw, Trash2, X } from "lucide-react";
import type { Registration } from "@/server/internship/queries";
import { STATUS_LABELS, STATUS_TRANSITIONS, type RegistrationStatus } from "@/server/internship/constants";
import {
  deleteRegistrationForeverAction,
  restoreRegistrationAction,
  saveRegistrationNotesAction,
  trashRegistrationAction,
  updateRegistrationStatusAction,
} from "@/server/internship/actions";
import ConfirmButton from "../ConfirmButton";

const STATUS_STYLES: Record<RegistrationStatus, string> = {
  pending: "border-amber-300 bg-amber-50 text-amber-800",
  verified: "border-emerald-300 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-300 bg-rose-50 text-rose-700",
  batch_allotted: "border-sky-300 bg-sky-50 text-sky-700",
};

function StatusBadge({ status }: { status: RegistrationStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

function When({ iso }: { iso: string }) {
  return <span suppressHydrationWarning>{new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span>;
}

export default function InternshipTable({ rows, inBin }: { rows: Registration[]; inBin: boolean }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Derive from the fresh rows so the drawer reflects revalidated data.
  const active = rows.find((r) => r.id === activeId) ?? null;

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-gradient-to-r from-primary/[0.08] to-accent/[0.06] text-left text-xs font-semibold uppercase tracking-wide text-primary">
              {["Reg. no.", "Student", "Track / mode", "College", "Payment", "Status", "Submitted", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                onClick={() => setActiveId(r.id)}
                className="cursor-pointer border-b border-border/60 align-top transition-colors hover:bg-primary/[0.035]"
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-heading">{r.registrationNo}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-heading">{r.name}</p>
                  <a href={`mailto:${r.email}`} onClick={(e) => e.stopPropagation()} className="block text-primary hover:underline">
                    {r.email}
                  </a>
                  <a href={`tel:${r.phone}`} onClick={(e) => e.stopPropagation()} className="block whitespace-nowrap text-muted-foreground hover:text-primary">
                    {r.phone}
                  </a>
                </td>
                <td className="px-4 py-3 text-heading">
                  <p>{r.domain}</p>
                  <p className="text-xs text-muted-foreground">{r.mode}</p>
                </td>
                <td className="max-w-[14rem] px-4 py-3 text-heading">
                  <p>{r.collegeName}</p>
                  {r.collegeIsCustom ? (
                    <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">custom</span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-heading">
                  <p className="font-mono text-xs">{r.payment.transactionId}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.payment.date} · ₹{r.payment.amount}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  <When iso={r.createdAt} />
                </td>
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-wrap items-center gap-2">
                    {inBin ? (
                      <BinActions id={r.id} />
                    ) : (
                      <>
                        {r.status === "pending" ? <QuickVerify id={r.id} /> : null}
                        <ConfirmButton
                          label="Delete"
                          icon={<Trash2 size={13} />}
                          variant="danger"
                          title="Move to Bin?"
                          message="This registration will be moved to the Bin. You can restore it or delete it permanently from there."
                          confirmLabel="Move to Bin"
                          action={() => trashRegistrationAction(r.id)}
                        />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {active ? <DetailModal reg={active} inBin={inBin} onClose={() => setActiveId(null)} /> : null}
    </>
  );
}

function QuickVerify({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={pending}
        title="Mark payment verified"
        onClick={() =>
          start(async () => {
            const res = await updateRegistrationStatusAction(id, "verified");
            setError(res.ok ? "" : res.message);
          })
        }
        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        <Check size={13} /> {pending ? "…" : "Verify"}
      </button>
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </>
  );
}

function BinActions({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => void (await restoreRegistrationAction(id)))}
        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-heading hover:bg-muted disabled:opacity-60"
      >
        <RotateCcw size={13} /> Restore
      </button>
      <ConfirmButton
        label="Delete forever"
        icon={<Trash2 size={13} />}
        variant="danger"
        title="Delete permanently?"
        message="This registration will be permanently deleted. This cannot be undone."
        confirmLabel="Delete forever"
        action={() => deleteRegistrationForeverAction(id)}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Detail modal                                                        */

function DetailModal({ reg, inBin, onClose }: { reg: Registration; inBin: boolean; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const loc = reg.location;
  const mapHref =
    loc && typeof loc.lat === "number" && typeof loc.lng === "number"
      ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}`
      : loc?.label
        ? `https://www.google.com/maps/search/${encodeURIComponent(loc.label)}`
        : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-heading">{reg.name}</h2>
            <p className="text-xs text-muted-foreground">
              <span className="font-mono">{reg.registrationNo}</span> · <When iso={reg.createdAt} />
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={reg.status} />
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-heading">
              <X size={18} />
            </button>
          </div>
        </div>

        <Section title="Student">
          <Row label="Email">
            <a href={`mailto:${reg.email}`} className="text-primary hover:underline">
              {reg.email}
            </a>
          </Row>
          <Row label="Phone">
            <a href={`tel:${reg.phone}`} className="text-primary hover:underline">
              {reg.phone}
            </a>
            {reg.altPhone ? <span className="text-muted-foreground"> · alt {reg.altPhone}</span> : null}
          </Row>
          <Row label="Gender">{reg.gender}</Row>
          <Row label="City / state">
            {reg.city || "—"}
            {reg.state ? `, ${reg.state}` : ""}
          </Row>
          <Row label="Last passed">
            {reg.lastCourse || "—"}
            {reg.percentage ? <span className="text-muted-foreground"> · {reg.percentage}</span> : null}
          </Row>
        </Section>

        <Section title="College & programme">
          <Row label="College">
            {reg.collegeName}
            {reg.collegeIsCustom ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">custom</span> : null}
          </Row>
          <Row label="Course">{reg.course}</Row>
          <Row label="Batch year">{reg.batch}</Row>
          <Row label="Enrolment no.">{reg.enrolmentNo || "—"}</Row>
          <Row label="College ID">
            {reg.idCard ? (
              <span className="inline-flex flex-wrap items-center gap-3">
                <a
                  href={`/api/admin/internship/id-card?id=${reg.id}&mode=view`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <Eye size={14} /> View
                </a>
                <a
                  href={`/api/admin/internship/id-card?id=${reg.id}&mode=download`}
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <Download size={14} /> Download
                </a>
              </span>
            ) : (
              <span className="text-muted-foreground">Not stored (see the registration email)</span>
            )}
          </Row>
          <Row label="Track">{reg.domain}</Row>
          <Row label="Mode">{reg.mode}</Row>
          <Row label="Terms accepted">
            <When iso={reg.termsAcceptedAt} />
          </Row>
        </Section>

        <Section title="Payment">
          <Row label="Transaction ID">
            <CopyText text={reg.payment.transactionId} />
          </Row>
          <Row label="Payment date">{reg.payment.date}</Row>
          <Row label="Reference">{reg.payment.reference || "—"}</Row>
          <Row label="Amount">₹{reg.payment.amount}</Row>
        </Section>

        {(reg.verifiedBy || reg.rejectionReason || reg.batchName) && (
          <Section title="Review">
            {reg.verifiedBy ? (
              <Row label="Reviewed by">
                {reg.verifiedBy}
                {reg.verifiedAt ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · <When iso={reg.verifiedAt} />
                  </span>
                ) : null}
              </Row>
            ) : null}
            {reg.batchName ? <Row label="Batch">{reg.batchName}</Row> : null}
            {reg.rejectionReason ? <Row label="Rejection reason">{reg.rejectionReason}</Row> : null}
          </Section>
        )}

        {loc ? (
          <Section title="Location">
            <Row label="Where">
              {loc.label}
              {mapHref ? (
                <>
                  {" "}
                  ·{" "}
                  <a href={mapHref} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    Map
                  </a>
                </>
              ) : null}
            </Row>
          </Section>
        ) : null}

        {!inBin ? (
          <div className="space-y-5 px-5 py-4">
            <StatusActions reg={reg} />
            <Notes reg={reg} />
          </div>
        ) : (
          <div className="flex gap-2 px-5 py-4">
            <BinActions id={reg.id} />
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-border px-5 py-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <dl className="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-2 text-sm">{children}</dl>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words text-heading">{children}</dd>
    </>
  );
}

function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono">{text}</span>
      <button
        type="button"
        title="Copy"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            /* clipboard unavailable: ignore */
          }
        }}
        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-heading"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Verification actions                                                */

function StatusActions({ reg }: { reg: Registration }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [batch, setBatch] = useState(reg.batchName ?? "");

  const allowed = STATUS_TRANSITIONS[reg.status];
  const can = (s: RegistrationStatus) => allowed.includes(s);

  const run = (next: RegistrationStatus, opts: { reason?: string; batchName?: string } = {}) =>
    start(async () => {
      const res = await updateRegistrationStatusAction(reg.id, next, opts);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) setRejecting(false);
    });

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium disabled:opacity-60";

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Verification</p>
      <div className="flex flex-wrap items-center gap-2">
        {can("verified") && reg.status !== "batch_allotted" ? (
          <button type="button" disabled={pending} onClick={() => run("verified")} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>
            <Check size={15} /> {reg.status === "rejected" ? "Verify anyway" : "Verify payment"}
          </button>
        ) : null}
        {can("rejected") && !rejecting ? (
          <button type="button" disabled={pending} onClick={() => setRejecting(true)} className={`${btn} border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100`}>
            <X size={15} /> Reject
          </button>
        ) : null}
        {reg.status === "batch_allotted" && can("verified") ? (
          <button type="button" disabled={pending} onClick={() => run("verified")} className={`${btn} border border-border bg-card text-heading hover:bg-muted`}>
            Revert to verified
          </button>
        ) : null}
        {(reg.status === "verified" || reg.status === "rejected") && can("pending") ? (
          <button type="button" disabled={pending} onClick={() => run("pending")} className={`${btn} border border-border bg-card text-heading hover:bg-muted`}>
            <RotateCcw size={14} /> Back to pending
          </button>
        ) : null}
      </div>

      {rejecting ? (
        <div className="mt-3 space-y-2">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Reason (emailed to the student), e.g. transaction not found"
            className="w-full rounded-lg border border-border bg-card p-2.5 text-sm text-heading outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <button type="button" disabled={pending || !reason.trim()} onClick={() => run("rejected", { reason })} className={`${btn} bg-rose-600 text-white hover:bg-rose-700`}>
              Confirm reject
            </button>
            <button type="button" onClick={() => setRejecting(false)} className={`${btn} border border-border bg-card text-heading hover:bg-muted`}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {reg.status === "verified" || reg.status === "batch_allotted" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            maxLength={100}
            placeholder="Batch name, e.g. FS-Nov-Online"
            className="h-9 min-w-[14rem] rounded-lg border border-border bg-card px-3 text-sm text-heading outline-none focus:border-primary"
          />
          <button type="button" disabled={pending || !batch.trim()} onClick={() => run("batch_allotted", { batchName: batch })} className={`${btn} bg-primary text-primary-foreground hover:opacity-90`}>
            {reg.status === "batch_allotted" ? "Update batch" : "Allot batch"}
          </button>
        </div>
      ) : null}

      {message ? (
        <p role="status" className={`mt-2 text-sm ${message.ok ? "text-emerald-700" : "text-rose-600"}`}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

function Notes({ reg }: { reg: Registration }) {
  const [notes, setNotes] = useState(reg.adminNotes ?? "");
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState("");
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Internal notes</p>
      <textarea
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setSaved("");
        }}
        rows={3}
        maxLength={2000}
        placeholder="Only visible to admins"
        className="w-full rounded-lg border border-border bg-card p-2.5 text-sm text-heading outline-none focus:border-primary"
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          disabled={pending || notes === (reg.adminNotes ?? "")}
          onClick={() =>
            start(async () => {
              const res = await saveRegistrationNotesAction(reg.id, notes);
              setSaved(res.message);
            })
          }
          className="h-9 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-heading hover:bg-muted disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save notes"}
        </button>
        {saved ? <span className="text-sm text-muted-foreground">{saved}</span> : null}
      </div>
    </div>
  );
}

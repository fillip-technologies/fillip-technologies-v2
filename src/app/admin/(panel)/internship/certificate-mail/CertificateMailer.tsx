"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Hash, Loader2, Mail, Square, XCircle } from "lucide-react";
import { autoAssignCertificateIdsAction, sendCertificateMailAction } from "@/server/internship/certificate-mail-actions";
import { saveCertificateIdAction } from "@/server/internship/actions";
import type { CertificateBatch } from "@/server/internship/queries";

export type BatchStudent = {
  id: string;
  name: string;
  email: string;
  registrationNo: string;
  domain: string;
  certificateId: string | null;
  certificateSentAt: string | null;
};

type RowState = { state: "sending" } | { state: "sent"; at: string } | { state: "failed"; message: string };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default function CertificateMailer({
  batches,
  unnamed,
  batch,
  students,
  sender,
}: {
  batches: CertificateBatch[];
  unnamed: number;
  batch: string;
  students: BatchStudent[];
  sender: { from: string; ownAccount: boolean; delaySeconds: number } | null;
}) {
  const router = useRouter();
  const ready = (s: BatchStudent) => Boolean(s.certificateId);
  // Default: everyone with a certificate ID who hasn't been mailed yet.
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(students.filter((s) => ready(s) && !s.certificateSentAt).map((s) => s.id))
  );
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number } | null>(null);
  const stopRef = useRef(false);
  const [prefix, setPrefix] = useState("FT-CERT-");
  const [digits, setDigits] = useState(4);
  const [assigning, setAssigning] = useState(false);
  const [assignMsg, setAssignMsg] = useState<{ ok: boolean; text: string } | null>(null);

  /** After an ID is set, tick the student for sending (if not mailed yet); after it's cleared, untick. */
  const onIdChanged = (id: string, certificateId: string) => {
    const student = students.find((x) => x.id === id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (!certificateId) next.delete(id);
      else if (!student?.certificateSentAt) next.add(id);
      return next;
    });
    router.refresh();
  };

  const autoAssign = async () => {
    setAssignMsg(null);
    setAssigning(true);
    try {
      const res = await autoAssignCertificateIdsAction(batch, prefix, digits);
      setAssignMsg({ ok: res.ok, text: res.message });
      if (res.assigned?.length) {
        setSelected((prev) => {
          const next = new Set(prev);
          for (const a of res.assigned!) next.add(a.id);
          return next;
        });
        router.refresh();
      }
    } catch {
      setAssignMsg({ ok: false, text: "Network error. Please try again." });
    } finally {
      setAssigning(false);
    }
  };

  const selectable = students.filter(ready);
  const allSelected = selectable.length > 0 && selectable.every((s) => selected.has(s.id));
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const missingId = students.length - selectable.length;
  const alreadySent = students.filter((s) => s.certificateSentAt).length;
  const queue = students.filter((s) => ready(s) && selected.has(s.id));
  const resendCount = queue.filter((s) => s.certificateSentAt).length;

  const start = async () => {
    if (!sender || queue.length === 0) return;
    const msg =
      `Email certificates to ${queue.length} student${queue.length === 1 ? "" : "s"} in "${batch}" from ${sender.from}?` +
      (resendCount ? `\n\n${resendCount} of them already got it and will get it again.` : "");
    if (!confirm(msg)) return;

    stopRef.current = false;
    setRunning(true);
    let done = 0;
    let failed = 0;
    setProgress({ done, total: queue.length, failed });

    for (const [i, s] of queue.entries()) {
      if (stopRef.current) break;
      if (i > 0 && sender.delaySeconds > 0) await new Promise((r) => setTimeout(r, sender.delaySeconds * 1000));
      if (stopRef.current) break;

      setRows((p) => ({ ...p, [s.id]: { state: "sending" } }));
      let res;
      try {
        res = await sendCertificateMailAction(s.id, note);
      } catch {
        res = { ok: false, message: "Network error." };
      }
      done += 1;
      if (res.ok) {
        setRows((p) => ({ ...p, [s.id]: { state: "sent", at: res.sentAt ?? new Date().toISOString() } }));
        setSelected((p) => {
          const next = new Set(p);
          next.delete(s.id);
          return next;
        });
      } else {
        failed += 1;
        setRows((p) => ({ ...p, [s.id]: { state: "failed", message: res.message } }));
      }
      setProgress({ done, total: queue.length, failed });
    }

    setRunning(false);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Batch picker */}
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="batch" className="text-sm font-medium text-heading">
          Batch
        </label>
        <select
          id="batch"
          value={batch}
          disabled={running}
          onChange={(e) =>
            router.push(
              e.target.value
                ? `/admin/internship/certificate-mail?batch=${encodeURIComponent(e.target.value)}`
                : "/admin/internship/certificate-mail"
            )
          }
          className="h-10 min-w-[16rem] rounded-lg border border-border bg-card px-3 text-sm text-heading outline-none focus:border-primary"
        >
          <option value="">Choose a batch…</option>
          {batches.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name} · {b.students} student{b.students === 1 ? "" : "s"}
              {b.sent ? ` · ${b.sent} sent` : ""}
            </option>
          ))}
        </select>
        {batches.length === 0 ? (
          <span className="text-sm text-muted-foreground">No batches yet. Allot students to a batch first.</span>
        ) : null}
      </div>
      {unnamed > 0 ? (
        <p className="text-xs text-muted-foreground">
          {unnamed} batch-allotted student{unnamed === 1 ? " has" : "s have"} no batch name and {unnamed === 1 ? "isn’t" : "aren’t"} listed
          here.
        </p>
      ) : null}

      {/* Sender */}
      {sender ? (
        <p className="text-sm text-body">
          Sending from <strong className="text-heading">{sender.from}</strong>{" "}
          <span className="text-muted-foreground">
            ({sender.ownAccount ? "Internship account" : "General account: no separate internship account set up"},{" "}
            {sender.delaySeconds}s between emails) ·{" "}
          </span>
          <Link href="/admin/internship/mail-settings" className="text-primary hover:underline">
            Mail settings
          </Link>
        </p>
      ) : (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-body">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            No mail account is set up, so certificates can’t be emailed.{" "}
            <Link href="/admin/internship/mail-settings" className="font-medium text-primary hover:underline">
              Set up internship mail
            </Link>
          </div>
        </div>
      )}

      {batch ? (
        <>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-muted px-3 py-1 text-heading">{students.length} students</span>
            <span className="rounded-full bg-muted px-3 py-1 text-heading">{selectable.length} with certificate ID</span>
            {missingId ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">{missingId} missing certificate ID</span>
            ) : null}
            {alreadySent ? (
              <span className="rounded-full bg-green-100 px-3 py-1 text-green-800">{alreadySent} already sent</span>
            ) : null}
          </div>

          {missingId > 0 ? (
            <div className="rounded-xl border border-amber-300/60 bg-amber-50/60 p-4 dark:bg-amber-500/5">
              <p className="text-sm font-medium text-heading">
                {missingId} student{missingId === 1 ? " has" : "s have"} no certificate ID
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Fill them all at once with the next numbers in sequence (continuing after the highest ID already used with
                this prefix), or type an ID in a row below.
              </p>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <label className="text-xs text-heading">
                  Prefix
                  <input
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value.replace(/\s/g, ""))}
                    maxLength={30}
                    disabled={running || assigning}
                    className="mt-1 block h-9 w-36 rounded-lg border border-border bg-card px-2 font-mono text-sm text-heading outline-none focus:border-primary"
                  />
                </label>
                <label className="text-xs text-heading">
                  Digits
                  <select
                    value={digits}
                    onChange={(e) => setDigits(Number(e.target.value))}
                    disabled={running || assigning}
                    className="mt-1 block h-9 rounded-lg border border-border bg-card px-2 text-sm text-heading"
                  >
                    {[3, 4, 5, 6].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="pb-2 font-mono text-xs text-muted-foreground">
                  e.g. {prefix}
                  {"1".padStart(digits, "0")}
                </span>
                <button
                  type="button"
                  onClick={autoAssign}
                  disabled={running || assigning || !prefix}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-heading px-3 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
                >
                  {assigning ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Hash size={14} aria-hidden="true" />}
                  Auto-fill {missingId} missing ID{missingId === 1 ? "" : "s"}
                </button>
              </div>
            </div>
          ) : null}
          {assignMsg ? (
            <p role="status" className={`text-sm ${assignMsg.ok ? "text-green-600" : "text-red-500"}`}>
              {assignMsg.text}
            </p>
          ) : null}

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="w-10 px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label="Select all with a certificate ID"
                      checked={allSelected}
                      disabled={running || selectable.length === 0}
                      onChange={() => setSelected(allSelected ? new Set() : new Set(selectable.map((s) => s.id)))}
                      className="accent-primary"
                    />
                  </th>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Certificate ID</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Send to ${s.name}`}
                        checked={selected.has(s.id)}
                        disabled={running || !ready(s)}
                        onChange={() => toggle(s.id)}
                        className="accent-primary"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-heading">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.registrationNo}</div>
                    </td>
                    <td className="px-3 py-2 text-body">{s.email}</td>
                    <td className="px-3 py-2">
                      <CertIdCell
                        key={s.certificateId ?? ""}
                        student={s}
                        disabled={running || assigning}
                        onSaved={(v) => onIdChanged(s.id, v)}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Status row={rows[s.id]} sentAt={s.certificateSentAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <label className="block text-sm text-heading">
            Message <span className="text-muted-foreground">(optional, added to every email)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
              rows={3}
              disabled={running}
              placeholder="e.g. Thank you for being part of this batch. Share your certificate on LinkedIn and tag us!"
              className="mt-1 w-full resize-y rounded-lg border border-border bg-card px-3 py-2 text-sm text-heading outline-none focus:border-primary"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            {running ? (
              <button
                type="button"
                onClick={() => (stopRef.current = true)}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-heading hover:bg-muted"
              >
                <Square size={14} aria-hidden="true" /> Stop
              </button>
            ) : (
              <button
                type="button"
                disabled={!sender || queue.length === 0}
                onClick={start}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <Mail size={16} aria-hidden="true" />
                Send certificates to {queue.length} student{queue.length === 1 ? "" : "s"}
              </button>
            )}
            {progress ? (
              <span role="status" className="text-sm text-body">
                {progress.done} / {progress.total} done
                {progress.failed ? <span className="text-red-500"> · {progress.failed} failed</span> : null}
                {!running && progress.done < progress.total ? " · stopped" : ""}
              </span>
            ) : null}
          </div>
          {running ? (
            <p className="text-xs text-muted-foreground">Keep this tab open until it finishes. Stopping is safe: students already sent are marked.</p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** Inline certificate ID editor: type and press Enter or Save. */
function CertIdCell({
  student,
  disabled,
  onSaved,
}: {
  student: BatchStudent;
  disabled: boolean;
  onSaved: (certificateId: string) => void;
}) {
  const [value, setValue] = useState(student.certificateId ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dirty = value.trim() !== (student.certificateId ?? "");

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await saveCertificateIdAction(student.id, value);
      if (res.ok) onSaved(value.trim());
      else setError(res.message);
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\s/g, ""))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            }
          }}
          maxLength={40}
          disabled={disabled || saving}
          placeholder="Missing: type ID"
          aria-label={`Certificate ID for ${student.name}`}
          className={`h-8 w-36 rounded-md border bg-background px-2 font-mono text-xs text-heading outline-none focus:border-primary ${
            student.certificateId ? "border-border" : "border-amber-400 placeholder:text-amber-700"
          }`}
        />
        {dirty ? (
          <button
            type="button"
            onClick={save}
            disabled={disabled || saving}
            className="h-8 rounded-md bg-primary px-2 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "…" : "Save"}
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
    </div>
  );
}

function Status({ row, sentAt }: { row?: RowState; sentAt: string | null }) {
  if (row?.state === "sending")
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Loader2 size={13} className="animate-spin" aria-hidden="true" /> Sending…
      </span>
    );
  if (row?.state === "failed")
    return (
      <span className="inline-flex items-start gap-1 text-xs text-red-600">
        <XCircle size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> {row.message}
      </span>
    );
  const at = row?.state === "sent" ? row.at : sentAt;
  if (at)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-green-700">
        <CheckCircle2 size={13} aria-hidden="true" /> Sent {fmt(at)}
      </span>
    );
  return <span className="text-xs text-muted-foreground">Not sent</span>;
}

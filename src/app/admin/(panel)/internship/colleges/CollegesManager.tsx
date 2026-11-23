"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Check, GitMerge, Pencil, Plus, Trash2, Upload } from "lucide-react";
import type { AdminCollege } from "@/server/internship/college-admin";
import {
  addCollegeAction,
  approveCollegeAction,
  importCollegesAction,
  mergeCollegeAction,
  rejectCollegeAction,
  renameCollegeAction,
  searchMergeTargetsAction,
  unlistCollegeAction,
} from "@/server/internship/college-actions";
import ConfirmButton from "../../ConfirmButton";

type Props = {
  tab: "pending" | "approved";
  q: string;
  page: number;
  pageSize: number;
  total: number;
  rows: AdminCollege[];
  counts: { approved: number; pending: number };
};

const input =
  "h-9 rounded-lg border border-border bg-card px-3 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const smallBtn =
  "inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-heading hover:bg-muted disabled:opacity-60";

export default function CollegesManager({ tab, q, page, pageSize, total, rows, counts }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(q);
  const [tools, setTools] = useState<"" | "add" | "import">("");
  const pages = Math.max(Math.ceil(total / pageSize), 1);

  const to = (over: Record<string, string>) => {
    const params = new URLSearchParams({ tab, ...(q ? { q } : {}), ...over });
    for (const [k, v] of [...params.entries()]) if (!v) params.delete(k);
    return `/admin/internship/colleges?${params.toString()}`;
  };

  const tabLink = (id: "pending" | "approved", label: string, count: number) => (
    <Link
      href={`/admin/internship/colleges?tab=${id}`}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium ${
        tab === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-heading hover:bg-muted"
      }`}
    >
      {label}
      <span className={`rounded-full px-2 py-0.5 text-xs ${tab === id ? "bg-white/20" : "bg-muted text-muted-foreground"}`}>{count}</span>
    </Link>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {tabLink("pending", "To review", counts.pending)}
        {tabLink("approved", "Approved", counts.approved)}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => setTools(tools === "add" ? "" : "add")} className={smallBtn}>
            <Plus size={13} /> Add college
          </button>
          <button type="button" onClick={() => setTools(tools === "import" ? "" : "import")} className={smallBtn}>
            <Upload size={13} /> Import list
          </button>
        </div>
      </div>

      {tools === "add" ? <AddForm onDone={() => setTools("")} /> : null}
      {tools === "import" ? <ImportForm onDone={() => setTools("")} /> : null}

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          router.push(to({ q: query.trim(), page: "" }));
        }}
        className="mb-4 flex gap-2"
      >
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search colleges" className={`${input} w-72`} aria-label="Search colleges" />
        <button type="submit" className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
          Search
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground shadow-sm">
          {tab === "pending" ? "Nothing to review. Custom colleges typed by students will show up here." : "No approved colleges yet. Add one or import a list."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-gradient-to-r from-primary/[0.08] to-accent/[0.06] text-left text-xs font-semibold uppercase tracking-wide text-primary">
                <th className="px-4 py-3 font-medium">College</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Used</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <CollegeRow key={c.id} college={c} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 ? (
        <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">
            Page {page} of {pages} · {total} total
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={to({ page: String(page - 1) })} className="rounded-full border border-border bg-card px-4 py-1.5 font-medium hover:bg-muted">
                Previous
              </Link>
            ) : null}
            {page < pages ? (
              <Link href={to({ page: String(page + 1) })} className="rounded-full border border-border bg-card px-4 py-1.5 font-medium hover:bg-muted">
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </>
  );
}

function CollegeRow({ college: c }: { college: AdminCollege }) {
  const [mode, setMode] = useState<"" | "rename" | "merge">("");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      const res = await fn();
      setError(res.ok ? "" : res.message);
      if (res.ok) setMode("");
    });

  return (
    <>
      <tr className="border-b border-border/60 align-top">
        <td className="px-4 py-3 font-medium text-heading">{c.name}</td>
        <td className="px-4 py-3 text-muted-foreground">{[c.city, c.state].filter(Boolean).join(", ") || "—"}</td>
        <td className="px-4 py-3 text-heading">{c.usageCount}</td>
        <td className="px-4 py-3 capitalize text-muted-foreground">{c.source}</td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {c.status === "pending" ? (
              <button type="button" disabled={pending} onClick={() => run(() => approveCollegeAction(c.id))} className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
                <Check size={13} /> Approve
              </button>
            ) : null}
            <button type="button" onClick={() => setMode(mode === "rename" ? "" : "rename")} className={smallBtn}>
              <Pencil size={12} /> Rename
            </button>
            <button type="button" onClick={() => setMode(mode === "merge" ? "" : "merge")} className={smallBtn}>
              <GitMerge size={12} /> Merge
            </button>
            {c.status === "pending" ? (
              <ConfirmButton
                label="Reject"
                icon={<Trash2 size={13} />}
                variant="danger"
                title="Remove this college?"
                message="It will be removed from the review list. Registrations that used it keep the name they typed."
                confirmLabel="Remove"
                action={() => rejectCollegeAction(c.id)}
              />
            ) : (
              <button type="button" disabled={pending} onClick={() => run(() => unlistCollegeAction(c.id))} className={smallBtn}>
                Unlist
              </button>
            )}
          </div>
          {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
        </td>
      </tr>
      {mode ? (
        <tr className="border-b border-border/60 bg-muted/40">
          <td colSpan={5} className="px-4 py-3">
            {mode === "rename" ? <RenameForm college={c} run={run} pending={pending} /> : <MergeForm college={c} run={run} pending={pending} />}
          </td>
        </tr>
      ) : null}
    </>
  );
}

type RunFn = (fn: () => Promise<{ ok: boolean; message: string }>) => void;

function RenameForm({ college: c, run, pending }: { college: AdminCollege; run: RunFn; pending: boolean }) {
  const [name, setName] = useState(c.name);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={150} className={`${input} w-80`} aria-label="New name" />
      <button type="button" disabled={pending || !name.trim()} onClick={() => run(() => renameCollegeAction(c.id, name, false))} className={smallBtn}>
        Save name
      </button>
      {c.status === "pending" ? (
        <button type="button" disabled={pending || !name.trim()} onClick={() => run(() => renameCollegeAction(c.id, name, true))} className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          Save &amp; approve
        </button>
      ) : null}
    </div>
  );
}

function MergeForm({ college: c, run, pending }: { college: AdminCollege; run: RunFn; pending: boolean }) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<AdminCollege[]>([]);
  const [searching, start] = useTransition();

  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">
        Merge <strong>{c.name}</strong> into an approved college. Registrations are repointed and this entry is removed.
      </p>
      <div className="flex gap-2">
        <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search approved colleges" className={`${input} w-72`} aria-label="Search merge target" />
        <button type="button" disabled={searching} onClick={() => start(async () => setResults((await searchMergeTargetsAction(term)).filter((r) => r.id !== c.id)))} className={smallBtn}>
          {searching ? "Searching…" : "Search"}
        </button>
      </div>
      {results.length ? (
        <ul className="mt-2 divide-y divide-border rounded-lg border border-border bg-card">
          {results.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="text-heading">
                {r.name} {r.city ? <span className="text-xs text-muted-foreground">· {r.city}</span> : null}
              </span>
              <button type="button" disabled={pending} onClick={() => run(() => mergeCollegeAction(c.id, r.id))} className={smallBtn}>
                Merge into this
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AddForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await addCollegeAction(name, city, state);
          setMsg({ ok: res.ok, text: res.message });
          if (res.ok) {
            setName("");
            setCity("");
            setState("");
            onDone();
          }
        });
      }}
      className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3"
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="College name" maxLength={150} className={`${input} w-72`} aria-label="College name" />
      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (optional)" className={`${input} w-40`} aria-label="City" />
      <input value={state} onChange={(e) => setState(e.target.value)} placeholder="State (optional)" className={`${input} w-40`} aria-label="State" />
      <button type="submit" disabled={pending || !name.trim()} className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
        {pending ? "Adding…" : "Add"}
      </button>
      {msg && !msg.ok ? <span className="text-sm text-rose-600">{msg.text}</span> : null}
    </form>
  );
}

function ImportForm({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="mb-4 rounded-xl border border-border bg-card p-3">
      <p className="mb-2 text-sm text-muted-foreground">
        One college per line: <code className="rounded bg-muted px-1">name, city, state</code> (city and state optional). Existing names are approved, not duplicated.
      </p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="w-full rounded-lg border border-border bg-card p-2.5 font-mono text-sm text-heading outline-none focus:border-primary" aria-label="Colleges to import" />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          disabled={pending || !text.trim()}
          onClick={() =>
            start(async () => {
              const res = await importCollegesAction(text);
              setMsg({ ok: res.ok, text: res.message });
              if (res.ok) {
                setText("");
                window.setTimeout(onDone, 1500);
              }
            })
          }
          className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Importing…" : "Import"}
        </button>
        {msg ? <span className={`text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</span> : null}
      </div>
    </div>
  );
}

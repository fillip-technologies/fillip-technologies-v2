"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Download, Search } from "lucide-react";
import { MODES, TRACKS } from "@/components/internship/constants";

type Values = { q: string; domain: string; mode: string; college: string };

const input =
  "h-10 rounded-lg border border-border bg-card px-3 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

/** Search + filters. Submitting rewrites the URL query so the server page re-queries. */
export default function InternshipFilters({
  initial,
  keep,
  exportQuery,
}: {
  initial: Values;
  /** Params preserved when filtering (the active status chip / Bin view). */
  keep: { status: string; view: string };
  exportQuery: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<Values>(initial);

  const apply = (next: Values) => {
    const params = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...keep, ...next })) if (val) params.set(k, val);
    const qs = params.toString();
    router.push(qs ? `/admin/internship?${qs}` : "/admin/internship");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    apply(v);
  };

  const set = (key: keyof Values, value: string, applyNow = false) => {
    const next = { ...v, [key]: value };
    setV(next);
    if (applyNow) apply(next);
  };

  return (
    <form onSubmit={onSubmit} className="mb-5 flex flex-wrap items-center gap-3">
      <div className="relative min-w-[16rem] flex-1">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={v.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder="Search name, email, phone, reg. no., transaction ID, college"
          className={`${input} w-full pl-9`}
          aria-label="Search registrations"
        />
      </div>
      <select value={v.domain} onChange={(e) => set("domain", e.target.value, true)} className={input} aria-label="Track">
        <option value="">All tracks</option>
        {TRACKS.map((t) => (
          <option key={t.id} value={t.title}>
            {t.name}
          </option>
        ))}
      </select>
      <select value={v.mode} onChange={(e) => set("mode", e.target.value, true)} className={input} aria-label="Mode">
        <option value="">All modes</option>
        {MODES.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <select value={v.college} onChange={(e) => set("college", e.target.value, true)} className={input} aria-label="College type">
        <option value="">Any college</option>
        <option value="listed">Listed college</option>
        <option value="custom">Custom college</option>
      </select>
      <button type="submit" className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
        Search
      </button>
      <a
        href={`/api/admin/internship/export${exportQuery ? `?${exportQuery}` : ""}`}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-heading hover:bg-muted"
      >
        <Download size={14} /> Export CSV
      </a>
    </form>
  );
}

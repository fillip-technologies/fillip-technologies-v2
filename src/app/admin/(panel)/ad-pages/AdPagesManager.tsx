"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Copy, CopyPlus, ExternalLink, Eye, Plus, Trash2 } from "lucide-react";
import {
  createAdPage,
  deleteAdPage,
  duplicateAdPage,
  setAdPageStatus,
} from "@/server/ad-landing/actions";
import { AD_SLUG_MAX } from "@/data/ad-landing/pages";
import { AD_DESIGN_INFO as DESIGN_INFO } from "@/data/ad-landing/page-form";
import type { AdDesignKey } from "@/data/ad-landing/types";
import type { AdPageRecord } from "@/server/ad-landing/pages";

type Service = { key: string; name: string };

const toSlug = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, AD_SLUG_MAX);

export default function AdPagesManager({
  pages,
  leadCounts,
  services,
}: {
  pages: AdPageRecord[];
  leadCounts: Record<string, number>;
  services: Service[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState("all");
  const [copied, setCopied] = useState<string | null>(null);

  const [service, setService] = useState(services[0]?.key ?? "");
  const [design, setDesign] = useState<AdDesignKey>("a");
  const [slug, setSlug] = useState("");
  const [label, setLabel] = useState("");

  const serviceName = (key: string) => services.find((s) => s.key === key)?.name ?? key;
  const visible = filter === "all" ? pages : pages.filter((p) => p.service === filter);
  const run = (fn: () => Promise<{ ok: boolean; message: string; id?: string }>, open = false) => {
    setMsg(null);
    startTransition(async () => {
      const res = await fn();
      setMsg({ ok: res.ok, text: res.message });
      if (res.ok && open && res.id) router.push(`/admin/ad-pages/${res.id}`);
      else router.refresh();
    });
  };

  const create = () =>
    run(() => createAdPage({ service, design, slug: toSlug(slug), label }), true);

  const remove = (p: AdPageRecord) => {
    const ok = window.confirm(
      `Delete “${p.label || p.variant}” for good?\n\nIf an ad still links to /lp/${p.service}/${p.variant}, ` +
        "visitors will see “page not found”. To stop a page safely, use Pause instead."
    );
    if (ok) run(() => deleteAdPage(p.id));
  };

  const copyUrl = async (p: AdPageRecord) => {
    const url = `${window.location.origin}/lp/${p.service}/${p.variant}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(p.id);
      setTimeout(() => setCopied((c) => (c === p.id ? null : c)), 1500);
    } catch {
      window.prompt("Copy this URL:", url);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create */}
      <div className="rounded-lg border border-border bg-card/40 p-5">
        <h2 className="mb-3 text-sm font-semibold text-heading">Create a new ad page</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Service" htmlFor="ad-service">
            <select
              id="ad-service"
              value={service}
              onChange={(e) => setService(e.target.value)}
              className={inputCls}
            >
              {services.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Design" htmlFor="ad-design">
            <select
              id="ad-design"
              value={design}
              onChange={(e) => setDesign(e.target.value === "b" ? "b" : "a")}
              className={inputCls}
            >
              {(Object.keys(DESIGN_INFO) as AdDesignKey[]).map((d) => (
                <option key={d} value={d}>
                  {DESIGN_INFO[d].name} – {DESIGN_INFO[d].hint}
                </option>
              ))}
            </select>
          </Field>
          <Field label="URL name" htmlFor="ad-slug">
            <input
              id="ad-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. diwali-offer"
              className={inputCls}
            />
          </Field>
          <Field label="Internal name (optional)" htmlFor="ad-label">
            <input
              id="ad-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Diwali 2026 – Google Search"
              className={inputCls}
            />
          </Field>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          URL: <code className="text-heading">/lp/{service}/{toSlug(slug) || "…"}</code> · starts
          with the service&apos;s default content and is live at once.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={create}
            disabled={pending || !service || !toSlug(slug)}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground transition-opacity disabled:opacity-60"
          >
            <Plus size={16} aria-hidden="true" /> {pending ? "Working…" : "Create page"}
          </button>
          {msg ? (
            <p role="status" className={`text-sm ${msg.ok ? "text-green-600" : "text-red-500"}`}>
              {msg.text}
            </p>
          ) : null}
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <Chip label="All" count={pages.length} active={filter === "all"} onClick={() => setFilter("all")} />
        {services.map((s) => {
          const n = pages.filter((p) => p.service === s.key).length;
          return n ? (
            <Chip key={s.key} label={s.name} count={n} active={filter === s.key} onClick={() => setFilter(s.key)} />
          ) : null;
        })}
      </div>

      {/* List */}
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-white">
        {visible.length === 0 ? (
          <li className="px-5 py-6 text-sm text-muted-foreground">No ad pages yet. Create one above.</li>
        ) : null}
        {visible.map((p) => {
          const live = p.status === "live";
          const path = `/lp/${p.service}/${p.variant}`;
          const leads = leadCounts[p.id] ?? 0;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
              <Link href={`/admin/ad-pages/${p.id}`} className="group min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-medium text-heading group-hover:text-primary">
                  {p.label || path}
                  <Badge tone={live ? "green" : "amber"}>{live ? "Live" : "Paused"}</Badge>
                  <Badge tone="slate">{DESIGN_INFO[p.design].name}</Badge>
                </p>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {serviceName(p.service)} · <code>{path}</code>
                </p>
                {p.previousSlugs.length ? (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    Old URL{p.previousSlugs.length > 1 ? "s" : ""} forwarding here:{" "}
                    {p.previousSlugs.map((s) => `/lp/${p.service}/${s}`).join(", ")}
                  </p>
                ) : null}
              </Link>

              <span
                className="w-20 text-right text-sm text-muted-foreground"
                title="Leads from this page (old URLs included), not counting the bin"
              >
                <strong className="text-heading">{leads}</strong> lead{leads === 1 ? "" : "s"}
              </span>

              <div className="flex items-center gap-1">
                <IconButton title={copied === p.id ? "Copied" : "Copy URL for the ad"} onClick={() => copyUrl(p)}>
                  {copied === p.id ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
                </IconButton>
                <IconAnchor href={`/admin/ad-preview/${p.id}`} title="Preview">
                  <Eye size={16} />
                </IconAnchor>
                {live ? (
                  <IconAnchor href={path} title="Open live page">
                    <ExternalLink size={16} />
                  </IconAnchor>
                ) : null}
                <IconButton title="Make a copy" onClick={() => run(() => duplicateAdPage(p.id))} disabled={pending}>
                  <CopyPlus size={16} />
                </IconButton>
                <button
                  type="button"
                  onClick={() => run(() => setAdPageStatus(p.id, live ? "paused" : "live"))}
                  disabled={pending}
                  className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                    live
                      ? "border-border text-body hover:bg-card"
                      : "border-primary/40 text-primary hover:bg-primary/10"
                  }`}
                >
                  {live ? "Pause" : "Go live"}
                </button>
                <IconButton title="Delete" onClick={() => remove(p)} disabled={pending} danger>
                  <Trash2 size={16} />
                </IconButton>
                <Link
                  href={`/admin/ad-pages/${p.id}`}
                  title="Edit"
                  aria-label="Edit"
                  className="rounded-md p-2 text-muted-foreground hover:bg-card"
                >
                  <ChevronRight size={18} />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-heading outline-none focus:border-primary";

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm text-body">
        {label}
      </label>
      {children}
    </div>
  );
}

function Badge({ tone, children }: { tone: "green" | "amber" | "slate"; children: React.ReactNode }) {
  const cls = {
    green: "bg-green-500/15 text-green-700",
    amber: "bg-amber-500/15 text-amber-700",
    slate: "bg-slate-500/10 text-slate-600",
  }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}>{children}</span>;
}

function Chip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? "border-primary bg-primary/10 text-primary" : "border-border text-body hover:bg-card"
      }`}
    >
      {label}
      <span className={`rounded-full px-1.5 text-xs ${active ? "bg-primary/20 text-primary" : "bg-card text-muted-foreground"}`}>
        {count}
      </span>
    </button>
  );
}

function IconButton({
  title,
  onClick,
  disabled,
  danger,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md p-2 transition-colors disabled:opacity-50 ${
        danger ? "text-red-500 hover:bg-red-500/10" : "text-muted-foreground hover:bg-card hover:text-heading"
      }`}
    >
      {children}
    </button>
  );
}

function IconAnchor({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      aria-label={title}
      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-card hover:text-heading"
    >
      {children}
    </a>
  );
}

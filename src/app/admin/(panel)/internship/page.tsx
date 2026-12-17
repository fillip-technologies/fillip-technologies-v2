import Link from "next/link";
import { redirect } from "next/navigation";
import { Mail } from "lucide-react";
import { getSession } from "@/server/auth/session";
import { countByStatus, listRegistrations, type RegistrationFilters } from "@/server/internship/queries";
import { countColleges } from "@/server/internship/college-admin";
import { REGISTRATION_STATUSES, STATUS_LABELS, type RegistrationStatus } from "@/server/internship/constants";
import { MODES, TRACKS } from "@/components/internship/constants";
import InternshipFilters from "./InternshipFilters";
import InternshipTable from "./InternshipTable";

export const metadata = { title: "Internships — Admin" };
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function InternshipDashboardPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!(await getSession())) redirect("/admin/login");

  const sp = await searchParams;
  const status = one(sp.status);
  const filters: RegistrationFilters = {
    q: one(sp.q),
    status: (REGISTRATION_STATUSES as readonly string[]).includes(status) ? (status as RegistrationStatus) : "",
    domain: TRACKS.some((t) => t.title === one(sp.domain)) ? one(sp.domain) : "",
    mode: (MODES as readonly string[]).includes(one(sp.mode)) ? one(sp.mode) : "",
    college: one(sp.college) === "custom" ? "custom" : one(sp.college) === "listed" ? "listed" : "",
    trashed: one(sp.view) === "bin",
    page: Math.max(parseInt(one(sp.page), 10) || 1, 1),
    pageSize: 25,
  };

  const [{ rows, total, page, pageSize }, counts, colleges] = await Promise.all([
    listRegistrations(filters),
    countByStatus(),
    countColleges(),
  ]);

  // Build a link that keeps the current filters and overrides some params.
  const href = (over: Record<string, string>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, one(v)])), ...over })) {
      if (v) params.set(k, v);
    }
    const qs = params.toString();
    return qs ? `/admin/internship?${qs}` : "/admin/internship";
  };

  const inBin = !!filters.trashed;
  const pages = Math.max(Math.ceil(total / pageSize), 1);
  const activeCount = REGISTRATION_STATUSES.reduce((n, s) => n + counts[s], 0);

  const chip = (label: string, count: number, active: boolean, to: string, tone = "") => (
    <Link
      key={label}
      href={to}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
        active ? "border-primary bg-primary text-primary-foreground" : `border-border bg-card text-heading hover:bg-muted ${tone}`
      }`}
    >
      {label}
      <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white/20" : "bg-muted text-muted-foreground"}`}>{count}</span>
    </Link>
  );

  return (
    <section className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-heading">Internship Registrations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify payments, allot batches and manage students registered through the internship page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/internship/certificate-mail"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Mail size={15} aria-hidden="true" />
          Send certificate mail
        </Link>
        <Link
          href="/admin/internship/mail-settings"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-heading hover:bg-muted"
        >
          Mail settings
        </Link>
        <Link
          href="/admin/internship/certificate-setup"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-heading hover:bg-muted"
        >
          Certificate setup
        </Link>
        <Link
          href="/admin/internship/colleges"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-heading hover:bg-muted"
        >
          Colleges
          {colleges.pending > 0 ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{colleges.pending} to review</span>
          ) : null}
        </Link>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {chip("All", activeCount, !inBin && !filters.status, href({ status: "", view: "", page: "" }))}
        {REGISTRATION_STATUSES.map((s) =>
          chip(STATUS_LABELS[s], counts[s], !inBin && filters.status === s, href({ status: s, view: "", page: "" }))
        )}
        {chip("Bin", counts.trashed, inBin, href({ view: "bin", status: "", page: "" }))}
      </div>

      <InternshipFilters
        initial={{ q: filters.q ?? "", domain: filters.domain ?? "", mode: filters.mode ?? "", college: filters.college ?? "" }}
        keep={{ status: filters.status ?? "", view: inBin ? "bin" : "" }}
        exportQuery={new URLSearchParams(
          Object.entries({
            q: filters.q ?? "",
            status: filters.status ?? "",
            domain: filters.domain ?? "",
            mode: filters.mode ?? "",
            college: filters.college ?? "",
            trashed: inBin ? "1" : "",
          }).filter(([, v]) => v)
        ).toString()}
      />

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground shadow-sm">
          {inBin ? "The Bin is empty." : "No registrations match. New ones from the internship page will appear here."}
        </p>
      ) : (
        <InternshipTable rows={rows} inBin={inBin} />
      )}

      {pages > 1 ? (
        <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">
            Page {page} of {pages} · {total} total
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={href({ page: String(page - 1) })} className="rounded-full border border-border bg-card px-4 py-1.5 font-medium hover:bg-muted">
                Previous
              </Link>
            ) : null}
            {page < pages ? (
              <Link href={href({ page: String(page + 1) })} className="rounded-full border border-border bg-card px-4 py-1.5 font-medium hover:bg-muted">
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </section>
  );
}

import type { ReactNode } from "react";
import { ArrowUpRight, BriefcaseBusiness, Building2, Check, ChevronDown, Clock, MapPin, Wallet } from "lucide-react";

/** One open role as saved from Admin → CMS → Careers → Open positions. */
export type JobRole = {
  title: string;
  company?: string;
  type?: string;
  experience?: string;
  salary?: string;
  location?: string;
  address?: string;
  description?: string;
  summary?: string;
  responsibilities?: string;
  requirements?: string;
  preferred?: string;
  offers?: string;
  workingDays?: string;
  timings?: string;
  workMode?: string;
  workLocation?: string;
};

/** "One per line" text → bullet points, dropping any bullet characters pasted in. */
function toPoints(text?: string): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s•●▪◦*\-–]+/, "").trim())
    .filter(Boolean);
}

function Heading({ children }: { children: ReactNode }) {
  return <h4 className="text-lg font-bold text-slate-950">{children}</h4>;
}

export default function JobOpening({ role }: { role: JobRole }) {
  const facts = [
    { icon: BriefcaseBusiness, label: "Experience", value: role.experience },
    { icon: Wallet, label: "Salary", value: role.salary },
    { icon: Clock, label: "Job Type", value: role.type },
    { icon: MapPin, label: "Location", value: role.location },
  ].filter((f) => f.value);

  const lists = [
    { title: "Key Responsibilities", points: toPoints(role.responsibilities) },
    { title: "Required Skills & Qualifications", points: toPoints(role.requirements) },
    { title: "Preferred Qualifications", points: toPoints(role.preferred) },
    { title: "What We Offer", points: toPoints(role.offers) },
  ].filter((l) => l.points.length);

  const hasSchedule = Boolean(role.workingDays || role.timings || role.workMode || role.workLocation);
  const schedule = [
    { label: "Working Days", value: role.workingDays },
    { label: "Office Timings", value: role.timings },
    { label: "Job Location", value: role.location },
    { label: "Work Mode", value: role.workMode },
    { label: "Work Location", value: role.workLocation },
  ].filter((s) => s.value);

  const hasDetails = Boolean(role.summary || role.address || lists.length || hasSchedule);

  return (
    <article className="overflow-hidden rounded-[24px] border border-slate-200 bg-white transition hover:border-primary/30 hover:shadow-xl">
      <div className="p-7 lg:p-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-2xl font-bold tracking-tight lg:text-3xl">{role.title}</h3>
            {role.company ? (
              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                <Building2 className="size-4 text-primary" />
                {role.company}
              </p>
            ) : null}
          </div>
          <a
            href="#apply"
            aria-label={`Apply for ${role.title}`}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Apply now <ArrowUpRight className="size-4" />
          </a>
        </div>

        {facts.length ? (
          <dl className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-3 rounded-2xl bg-slate-50 p-4">
                <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold leading-6 text-slate-900">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        ) : null}

        {role.description ? <p className="mt-6 max-w-3xl leading-7 text-slate-600">{role.description}</p> : null}
      </div>

      {hasDetails ? (
        <details className="group border-t border-slate-200">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-7 py-4 text-sm font-semibold text-primary transition hover:bg-primary/[0.03] lg:px-9 [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">View full job description</span>
            <span className="hidden group-open:inline">Hide job description</span>
            <ChevronDown className="size-4 transition group-open:rotate-180" />
          </summary>

          <div className="space-y-10 px-7 pb-9 pt-4 lg:px-9">
            {role.address ? (
              <p className="flex items-start gap-2 text-sm leading-6 text-slate-600">
                <MapPin className="mt-1 size-4 shrink-0 text-primary" />
                <span>
                  <strong className="font-semibold text-slate-900">Office address: </strong>
                  {role.address}
                </span>
              </p>
            ) : null}

            {role.summary ? (
              <div>
                <Heading>Job Summary</Heading>
                <p className="mt-3 max-w-4xl whitespace-pre-line leading-7 text-slate-600">{role.summary}</p>
              </div>
            ) : null}

            {lists.length ? (
              <div className="grid gap-10 lg:grid-cols-2">
                {lists.map(({ title, points }) => (
                  <div key={title}>
                    <Heading>{title}</Heading>
                    <ul className="mt-4 space-y-3">
                      {points.map((point, i) => (
                        <li key={i} className="flex gap-3 text-sm leading-6 text-slate-600">
                          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                            <Check className="size-3" />
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : null}

            {hasSchedule ? (
              <div>
                <Heading>Working Schedule</Heading>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {schedule.map(({ label, value }) => (
                    <div key={label} className="rounded-2xl border border-slate-200 p-4">
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
                      <dd className="mt-1 text-sm font-semibold leading-6 text-slate-900">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            <a
              href="#apply"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Apply for this role <ArrowUpRight className="size-4" />
            </a>
          </div>
        </details>
      ) : null}
    </article>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdService } from "@/data/ad-landing/pages";
import { toAdPageForm } from "@/data/ad-landing/page-form";
import { countLeadsByAdPage, getAdPageRecord } from "@/server/ad-landing/pages";
import AdPageEditor from "./AdPageEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit ad page" };

export default async function AdPageEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = await getAdPageRecord(id);
  if (!page) notFound();
  const service = getAdService(page.service);
  const leads = (await countLeadsByAdPage([page]))[page.id] ?? 0;
  const path = `/lp/${page.service}/${page.variant}`;

  return (
    <section className="max-w-3xl">
      <nav className="mb-2 text-sm text-muted-foreground">
        <Link href="/admin/ad-pages" className="hover:text-heading">
          Ad pages
        </Link>{" "}
        / {page.label || path}
      </nav>
      <h1 className="mb-1 text-lg font-semibold text-heading">{page.label || path}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {service?.name ?? page.service} · <code>{path}</code> ·{" "}
        <span className={page.status === "live" ? "text-green-600" : "text-amber-600"}>
          {page.status === "live" ? "Live" : "Paused"}
        </span>{" "}
        · {leads} lead{leads === 1 ? "" : "s"}
      </p>

      {service ? (
        <AdPageEditor
          id={page.id}
          serviceKey={page.service}
          defaults={service}
          initial={toAdPageForm(page)}
        />
      ) : (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          This page uses the service &ldquo;{page.service}&rdquo;, which no longer exists in the code,
          so it can&apos;t be shown or edited. Delete it from the list, or ask a developer to restore
          the service.
        </p>
      )}
    </section>
  );
}

import Link from "next/link";
import { Settings2 } from "lucide-react";
import { AD_SERVICES } from "@/data/ad-landing/pages";
import { countLeadsByAdPage, listAdPageRecords } from "@/server/ad-landing/pages";
import AdPagesManager from "./AdPagesManager";

export const metadata = { title: "Ad Pages" };
export const dynamic = "force-dynamic";

export default async function AdPagesListPage() {
  const pages = await listAdPageRecords();
  const leadCounts = await countLeadsByAdPage(pages);

  return (
    <section className="max-w-5xl">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-heading">Ad pages</h1>
        <Link
          href="/admin/ad-pages/settings"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-white px-3 py-1.5 text-sm font-medium text-body transition-colors hover:border-primary hover:text-primary"
        >
          <Settings2 size={16} aria-hidden="true" /> Tracking, GTM &amp; phone number
        </Link>
      </div>
      <p className="mb-5 text-sm text-muted-foreground">
        Landing pages for Google Ads and Meta Ads. Each page shows one service in one design.
        Create a page, copy its URL into the ad, and change its headline, offer or colours any
        time. Leads from these pages appear under Leads with the tag &ldquo;Ad Pages&rdquo;.
      </p>

      <details className="mb-6 rounded-lg border border-border bg-card/40 p-4 text-sm text-body">
        <summary className="cursor-pointer font-medium text-heading">How it works</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>
            <strong>URL</strong> is <code>/lp/&lt;service&gt;/&lt;name&gt;</code>. You choose the
            name, e.g. <code>/lp/website-designing/diwali-offer</code>.
          </li>
          <li>
            <strong>Changing a URL is safe</strong>: the old URL keeps working and forwards
            visitors (with their ad tracking) to the new one.
          </li>
          <li>
            <strong>Pause</strong> a page when its ad stops. Anyone who still opens it is sent to
            the service&apos;s main page, never to an error page.
          </li>
          <li>
            <strong>Empty fields use the service&apos;s default text.</strong> Change only what this
            campaign needs: headline, offer, colours.
          </li>
          <li>
            Services, packages, FAQs and the designs themselves are in code. Ask a developer to
            add a new service or design.
          </li>
          <li>
            For tracking, add UTM tags in the ad (e.g. <code>?utm_source=google&amp;utm_campaign=diwali</code>).
            Google and Meta click ids are captured automatically.
          </li>
        </ul>
      </details>

      <AdPagesManager
        pages={pages}
        leadCounts={leadCounts}
        services={AD_SERVICES.map((s) => ({ key: s.key, name: s.name }))}
      />
    </section>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import AdLandingPage from "@/components/ad-landing/AdLandingPage";
import { resolveAdPage } from "@/data/ad-landing/pages";
import { getSession } from "@/server/auth/session";
import { getAdPageRecord } from "@/server/ad-landing/pages";
import { getAdSharedData } from "@/server/ad-landing/shared";

/**
 * Full-screen preview of one ad page, saved state, for admins. Outside the
 * (panel) group so the page isn't squeezed next to the sidebar, and outside
 * /lp so no tracking fires. Works for paused pages too.
 */
export const dynamic = "force-dynamic";
export const metadata = { title: "Ad page preview", robots: { index: false, follow: false } };

export default async function AdPagePreview({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) redirect("/admin/login");
  const { id } = await params;
  const record = await getAdPageRecord(id);
  const page = record ? resolveAdPage(record) : null;
  if (!record || !page) notFound();

  const shared = await getAdSharedData();
  const live = record.status === "live";

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-slate-900 px-4 py-2.5 text-sm text-white">
        <Link
          href={`/admin/ad-pages/${record.id}`}
          className="inline-flex items-center gap-1.5 font-medium text-white/80 hover:text-white"
        >
          <ArrowLeft size={15} aria-hidden="true" /> Back to editor
        </Link>
        <span className="font-semibold">Preview</span>
        <span className="text-white/60">
          Saved version · form is turned off ·{" "}
          <span className={live ? "text-emerald-300" : "text-amber-300"}>
            {live ? "Live" : "Paused: visitors are sent to the service page"}
          </span>
        </span>
        {live ? (
          <a
            href={page.path}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 text-white/80 hover:text-white"
          >
            {page.path} <ExternalLink size={14} aria-hidden="true" />
          </a>
        ) : null}
      </div>
      <AdLandingPage page={page} shared={shared} preview />
    </>
  );
}

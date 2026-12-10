import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import AdLandingPage from "@/components/ad-landing/AdLandingPage";
import ForwardKeepingQuery from "@/components/ad-landing/ForwardKeepingQuery";
import { findAdPage, listLiveAdPages } from "@/server/ad-landing/pages";
import { getAdSharedData } from "@/server/ad-landing/shared";

// Pages are edited from Admin → Ad Pages, which refreshes them on save. Client
// logos and testimonials come from the CMS: refresh at most every 10 minutes,
// like the other DB-backed pages.
export const revalidate = 600;

type Props = { params: Promise<{ service: string; variant: string }> };

export async function generateStaticParams() {
  return listLiveAdPages();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service, variant } = await params;
  const match = await findAdPage(service, variant);
  if (match?.kind !== "page") return {};
  const { seo } = match.page.content;
  return {
    title: { absolute: seo.title },
    description: seo.description,
    robots: { index: false, follow: false },
  };
}

export default async function AdLandingRoute({ params }: Props) {
  const { service, variant } = await params;
  const match = await findAdPage(service, variant);
  if (!match) notFound();

  // The page was renamed in the admin. Forward in the browser, so the ad's
  // gclid / fbclid / UTM values come along to the new URL.
  if (match.kind === "moved") return <ForwardKeepingQuery to={match.to} />;

  // A paused page may still have an ad pointing at it: send those visitors to
  // the service's main page instead of a 404, so the click isn't wasted.
  const { page } = match;
  if (page.entry.status === "paused") redirect(page.content.fallbackUrl);

  const shared = await getAdSharedData();
  return <AdLandingPage page={page} shared={shared} />;
}

import type { ResolvedAdPage } from "@/data/ad-landing/types";
import SectionList from "../SectionList";
import AdFooter from "../sections/AdFooter";
import AdHeader from "../sections/AdHeader";
import HeroA from "../sections/HeroA";
import StickyMobileBar from "../sections/StickyMobileBar";
import type { AdSharedData } from "../types";

/**
 * Design A: "detailed". Light, longer page with the full form beside the
 * offer and in-page navigation. Natural fit for Google Search ads, where the
 * visitor is already looking and reads before acting.
 */
export default function DesignA({ page, shared }: { page: ResolvedAdPage; shared: AdSharedData }) {
  return (
    <>
      <AdHeader design="a" sections={page.sections} contact={shared.contact} ctaLabel="Get Free Quote" />
      <main>
        <HeroA page={page} contact={shared.contact} />
        <SectionList page={page} shared={shared} />
      </main>
      <AdFooter />
      <StickyMobileBar contact={shared.contact} ctaLabel="Get Free Quote" />
    </>
  );
}

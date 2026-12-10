import type { ResolvedAdPage } from "@/data/ad-landing/types";
import SectionList from "../SectionList";
import AdFooter from "../sections/AdFooter";
import AdHeader from "../sections/AdHeader";
import HeroB from "../sections/HeroB";
import StickyMobileBar from "../sections/StickyMobileBar";
import type { AdSharedData } from "../types";

/**
 * Design B: "offer first". Dark hero with a big price and the short form
 * (name, phone, need), compact sections and the form repeated at the end.
 * Natural fit for Meta ads, where the visitor was scrolling and decides fast.
 */
export default function DesignB({ page, shared }: { page: ResolvedAdPage; shared: AdSharedData }) {
  return (
    <>
      <AdHeader design="b" sections={page.sections} contact={shared.contact} ctaLabel={page.content.hero.primaryCta} />
      <main>
        <HeroB page={page} />
        <SectionList page={page} shared={shared} />
      </main>
      <AdFooter />
      <StickyMobileBar contact={shared.contact} ctaLabel={page.content.offer ? "Get This Offer" : "Get Free Quote"} />
    </>
  );
}

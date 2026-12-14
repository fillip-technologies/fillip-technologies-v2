import type { AdSectionKey, ResolvedAdPage } from "@/data/ad-landing/types";
import Benefits from "./sections/Benefits";
import Faq from "./sections/Faq";
import FinalCta from "./sections/FinalCta";
import LogosStrip from "./sections/LogosStrip";
import Packages from "./sections/Packages";
import Portfolio from "./sections/Portfolio";
import Process from "./sections/Process";
import StatsBand from "./sections/StatsBand";
import Testimonials from "./sections/Testimonials";
import WhyUs from "./sections/WhyUs";
import type { AdSharedData } from "./types";

/** Renders a page's body sections in the order its content asks for. */
export default function SectionList({ page, shared }: { page: ResolvedAdPage; shared: AdSharedData }) {
  return (
    <>
      {page.sections.map((key) => (
        <Section key={key} sectionKey={key} page={page} shared={shared} />
      ))}
    </>
  );
}

function Section({
  sectionKey,
  page,
  shared,
}: {
  sectionKey: AdSectionKey;
  page: ResolvedAdPage;
  shared: AdSharedData;
}) {
  const { content } = page;
  const design = page.entry.design;

  switch (sectionKey) {
    case "logos":
      return <LogosStrip logos={shared.logos} design={design} />;
    case "stats":
      return <StatsBand stats={content.stats} />;
    case "benefits":
      return <Benefits benefits={content.benefits} design={design} />;
    case "portfolio":
      return content.portfolio ? <Portfolio portfolio={content.portfolio} design={design} /> : null;
    case "packages":
      return content.packages ? <Packages packages={content.packages} design={design} /> : null;
    case "process":
      return <Process process={content.process} design={design} />;
    case "whyUs":
      return <WhyUs whyUs={content.whyUs} design={design} />;
    case "testimonials":
      return <Testimonials items={shared.testimonials} design={design} />;
    case "faq":
      return <Faq faq={content.faq} design={design} />;
    case "finalCta":
      return <FinalCta page={page} contact={shared.contact} />;
  }
}

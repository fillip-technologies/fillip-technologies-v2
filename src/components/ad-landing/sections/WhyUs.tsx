import type { AdDesignKey, AdServiceContent } from "@/data/ad-landing/types";
import { AD_ICONS } from "../icons";
import { Backdrop, Container, SectionHeading, sectionPadding } from "./parts";

/** Reasons to trust Fillip, on a dark aurora band so it breaks up the page. */
export default function WhyUs({ whyUs, design }: { whyUs: AdServiceContent["whyUs"]; design: AdDesignKey }) {
  return (
    <section className={`relative overflow-hidden bg-[#070B1A] ${sectionPadding(design)}`}>
      <Backdrop variant="dark" />
      <Container className="relative">
        <SectionHeading eyebrow="Why Fillip" title={whyUs.title} subtitle={whyUs.subtitle} dark />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {whyUs.items.map((item) => {
            const Icon = AD_ICONS[item.icon];
            return (
              <li
                key={item.title}
                className="group rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-lp-accent/40 hover:bg-white/[0.07]"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-lp-accent shadow-[0_0_30px_-8px_var(--lp-accent)]">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold tracking-tight text-white">{item.title}</h3>
                <p className="mt-2 text-[15px] leading-6 text-white/60">{item.description}</p>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

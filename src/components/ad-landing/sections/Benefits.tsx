import type { AdDesignKey, AdServiceContent } from "@/data/ad-landing/types";
import { AD_ICONS } from "../icons";
import { Backdrop, Container, GLASS_CARD, SectionHeading, sectionPadding } from "./parts";

/** What the client gets. A: roomy glass cards. B: compact rows, quicker to scan. */
export default function Benefits({
  benefits,
  design,
}: {
  benefits: AdServiceContent["benefits"];
  design: AdDesignKey;
}) {
  return (
    <section id="services" className={`relative scroll-mt-20 overflow-hidden bg-white ${sectionPadding(design)}`}>
      <Backdrop />
      <Container className="relative">
        <SectionHeading eyebrow="What you get" title={benefits.title} subtitle={benefits.subtitle} />
        <ul className={`mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${design === "b" ? "lg:gap-4" : "lg:gap-6"}`}>
          {benefits.items.map((item) => {
            const Icon = AD_ICONS[item.icon];
            return design === "a" ? (
              <li
                key={item.title}
                className={`group relative overflow-hidden p-7 transition duration-300 hover:-translate-y-1 hover:border-lp-primary/20 hover:shadow-[0_24px_60px_-18px_var(--lp-primary)] ${GLASS_CARD}`}
              >
                <div
                  aria-hidden="true"
                  className="absolute -right-10 -top-10 size-32 rounded-full bg-lp-primary/15 opacity-0 blur-[50px] transition-opacity duration-300 group-hover:opacity-100"
                />
                <span className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-lp-primary to-lp-primary-dark text-white shadow-[0_10px_24px_-8px_var(--lp-primary)]">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="relative mt-5 text-lg font-bold tracking-tight text-slate-900">{item.title}</h3>
                <p className="relative mt-2 text-[15px] leading-6 text-slate-500">{item.description}</p>
              </li>
            ) : (
              <li key={item.title} className={`flex gap-4 p-5 ${GLASS_CARD}`}>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-lp-primary to-lp-primary-dark text-white shadow-[0_10px_24px_-8px_var(--lp-primary)]">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-bold tracking-tight text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

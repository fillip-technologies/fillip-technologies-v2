import type { AdDesignKey, AdServiceContent } from "@/data/ad-landing/types";
import { Backdrop, Container, GLASS_CARD, LIGHT_BASE, SectionHeading, sectionPadding } from "./parts";

/** Numbered steps from first call to delivery, joined by a gradient line. */
export default function Process({ process, design }: { process: AdServiceContent["process"]; design: AdDesignKey }) {
  return (
    <section id="process" className={`relative scroll-mt-20 overflow-hidden ${LIGHT_BASE} ${sectionPadding(design)}`}>
      <Backdrop />
      <Container className="relative">
        <SectionHeading eyebrow="How it works" title={process.title} subtitle={process.subtitle} />
        <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <span
            aria-hidden="true"
            className="absolute left-[12%] right-[12%] top-[52px] hidden h-px bg-gradient-to-r from-transparent via-lp-primary/40 to-transparent lg:block"
          />
          {process.steps.map((step, i) => (
            <li key={step.title} className={`relative px-6 pb-7 pt-6 text-center ${GLASS_CARD}`}>
              <span className="relative mx-auto flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-lp-primary to-lp-primary-dark text-lg font-bold text-white shadow-[0_12px_28px_-8px_var(--lp-primary)] ring-4 ring-white">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">{step.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-[15px] leading-6 text-slate-500">{step.description}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

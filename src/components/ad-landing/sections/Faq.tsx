import { Plus } from "lucide-react";
import type { AdDesignKey, AdServiceContent } from "@/data/ad-landing/types";
import { Backdrop, Container, LIGHT_BASE, SectionHeading, sectionPadding } from "./parts";

/** Questions and answers. Native <details>, so it works without JavaScript. */
export default function Faq({ faq, design }: { faq: AdServiceContent["faq"]; design: AdDesignKey }) {
  return (
    <section id="faq" className={`relative scroll-mt-20 overflow-hidden ${LIGHT_BASE} ${sectionPadding(design)}`}>
      <Backdrop />
      <Container className="relative max-w-3xl">
        <SectionHeading eyebrow="FAQs" title="Frequently Asked Questions" />
        <div className="mt-10 space-y-3">
          {faq.map((item, i) => (
            <details
              key={item.question}
              open={i === 0}
              className="group rounded-2xl border border-white/80 bg-white/75 px-6 py-5 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] ring-1 ring-slate-900/[0.04] transition open:bg-white open:shadow-[0_18px_50px_-18px_var(--lp-primary)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold tracking-tight text-slate-900 [&::-webkit-details-marker]:hidden">
                {item.question}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lp-tint text-lp-primary transition group-open:rotate-45 group-open:bg-gradient-to-br group-open:from-lp-primary group-open:to-lp-primary-dark group-open:text-white">
                  <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
                </span>
              </summary>
              <p className="mt-3 pr-10 text-[15px] leading-7 text-slate-500">{item.answer}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

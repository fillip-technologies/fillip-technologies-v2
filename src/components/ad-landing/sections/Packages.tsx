import { Check } from "lucide-react";
import type { AdDesignKey, AdServiceContent } from "@/data/ad-landing/types";
import { Backdrop, Container, ENQUIRY_ID, GLASS_CARD, SectionHeading, sectionPadding } from "./parts";

type PackagesContent = NonNullable<AdServiceContent["packages"]>;

/** Price cards. Every card's button goes to the lead form, not a checkout. */
export default function Packages({ packages, design }: { packages: PackagesContent; design: AdDesignKey }) {
  return (
    <section id="pricing" className={`relative scroll-mt-20 overflow-hidden bg-white ${sectionPadding(design)}`}>
      <Backdrop />
      <Container className="relative">
        <SectionHeading eyebrow="Pricing" title={packages.title} subtitle={packages.subtitle} />
        <ul className="mt-14 grid items-stretch gap-6 lg:grid-cols-3">
          {packages.items.map((p) => (
            <li
              key={p.name}
              className={`relative flex flex-col p-7 sm:p-8 ${
                p.featured
                  ? "rounded-3xl bg-gradient-to-br from-lp-primary via-lp-primary to-lp-primary-dark text-white shadow-[0_30px_70px_-20px_var(--lp-primary)] lg:-my-4 lg:py-12"
                  : `text-slate-900 ${GLASS_CARD} rounded-3xl`
              }`}
            >
              {p.featured && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
                  >
                    <div className="absolute -right-16 -top-16 size-48 rounded-full bg-lp-accent/40 blur-[60px]" />
                    <div className="absolute -bottom-20 -left-10 size-48 rounded-full bg-white/15 blur-[60px]" />
                  </div>
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-lp-accent px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-950 shadow-[0_8px_20px_-6px_var(--lp-accent)]">
                    Most popular
                  </span>
                </>
              )}
              <h3 className="relative text-lg font-bold tracking-tight">{p.name}</h3>
              <p className={`relative mt-1 text-sm ${p.featured ? "text-white/70" : "text-slate-500"}`}>{p.bestFor}</p>
              {p.priceLabel && (
                <p
                  className={`relative mt-6 text-xs font-bold uppercase tracking-[0.14em] ${
                    p.featured ? "text-white/60" : "text-slate-400"
                  }`}
                >
                  {p.priceLabel}
                </p>
              )}
              <p className={`relative flex items-baseline gap-1 ${p.priceLabel ? "mt-1" : "mt-6"}`}>
                <span className="text-4xl font-bold tracking-[-0.03em]">{p.price}</span>
                {p.per && (
                  <span className={`text-base font-semibold ${p.featured ? "text-white/75" : "text-slate-500"}`}>
                    {p.per}
                  </span>
                )}
              </p>
              <div className={`relative my-6 h-px ${p.featured ? "bg-white/15" : "bg-slate-900/[0.07]"}`} />
              <ul className="relative flex-1 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[15px]">
                    <span
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                        p.featured ? "bg-white/15 text-lp-accent" : "bg-lp-tint text-lp-primary"
                      }`}
                    >
                      <Check className="size-3" strokeWidth={3.5} aria-hidden="true" />
                    </span>
                    <span className={p.featured ? "text-white/90" : "text-slate-600"}>{f}</span>
                  </li>
                ))}
              </ul>
              <a
                href={`#${ENQUIRY_ID}`}
                className={`relative mt-8 inline-flex items-center justify-center rounded-full px-6 py-3.5 text-sm font-bold transition hover:-translate-y-0.5 ${
                  p.featured
                    ? "bg-white text-lp-primary shadow-lg shadow-black/15 hover:bg-lp-tint"
                    : "border border-lp-primary/25 bg-white/70 text-lp-primary hover:border-lp-primary/50 hover:bg-lp-tint"
                }`}
              >
                Get This Plan
              </a>
            </li>
          ))}
        </ul>
        {packages.note && <p className="mt-10 text-center text-sm text-slate-500">{packages.note}</p>}
      </Container>
    </section>
  );
}

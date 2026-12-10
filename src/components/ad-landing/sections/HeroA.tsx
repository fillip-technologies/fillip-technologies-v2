import { Check, Star } from "lucide-react";
import AdLeadForm from "../AdLeadForm";
import type { AdContact } from "@/data/ad-landing/settings";
import type { ResolvedAdPage } from "@/data/ad-landing/types";
import OfferPrice from "./OfferPrice";
import { Backdrop, Container, ENQUIRY_ID, Eyebrow, LIGHT_BASE, PrimaryCta, WhatsAppCta } from "./parts";

/**
 * Design A hero: detailed and light, on the home page's pastel mesh. Offer on
 * the left, the full lead form on the right (below the offer on mobile).
 * Built for search traffic that reads before it acts.
 */
export default function HeroA({ page, contact }: { page: ResolvedAdPage; contact: AdContact }) {
  const { content, entry } = page;
  const { hero, offer, form, stats } = content;

  return (
    <section className={`relative overflow-hidden ${LIGHT_BASE}`}>
      <Backdrop variant="hero" />

      <Container className="relative pb-16 pt-10 sm:pt-14 lg:pb-24 lg:pt-16">
        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <Eyebrow>{hero.badge}</Eyebrow>

            <h1 className="mt-6 text-[36px] font-bold leading-[1.04] tracking-[-0.04em] text-slate-900 sm:text-5xl lg:text-[58px]">
              {hero.title} <span className="lp-highlight">{hero.highlight}</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-[1.72] text-slate-500 sm:text-lg">{hero.subtitle}</p>

            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {hero.bullets.map((b) => (
                <li key={b} className="flex items-center gap-2.5 text-[15px] font-semibold text-slate-800">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-lp-primary to-lp-primary-dark text-white shadow-[0_6px_14px_-4px_var(--lp-primary)]">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            {offer && (
              <div className="mt-8 inline-block rounded-3xl border border-white/80 bg-white/60 px-6 py-5 shadow-[0_18px_50px_-18px_rgba(15,23,42,0.22)] backdrop-blur-xl">
                <OfferPrice offer={offer} />
              </div>
            )}

            <div className="mt-8 hidden flex-col gap-3 sm:flex-row lg:flex">
              <PrimaryCta label={hero.primaryCta} />
              <WhatsAppCta contact={contact} />
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-slate-900/[0.07] pt-6">
              {stats.slice(0, 3).map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-bold tracking-tight text-slate-900">{s.value}</p>
                  <p className="text-xs font-medium text-slate-500">{s.label}</p>
                </div>
              ))}
              <div className="flex items-center gap-1" role="img" aria-label="5-star rated">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                ))}
              </div>
            </div>
          </div>

          <div id={ENQUIRY_ID} tabIndex={-1} className="scroll-mt-24 lg:sticky lg:top-24">
            <div className="relative rounded-[28px] bg-gradient-to-br from-white via-lp-primary/25 to-lp-accent/40 p-px shadow-[0_30px_80px_-20px_rgba(15,23,42,0.25)]">
              <div className="rounded-[27px] bg-white/90 p-6 backdrop-blur-xl sm:p-8">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{form.title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-500">{form.subtitle}</p>
                <div className="mt-6">
                  <AdLeadForm variant="full" service={entry.service} pageVariant={entry.variant} form={form} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

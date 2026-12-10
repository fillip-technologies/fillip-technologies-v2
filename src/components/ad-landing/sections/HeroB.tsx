import { Check, Star } from "lucide-react";
import AdLeadForm from "../AdLeadForm";
import type { ResolvedAdPage } from "@/data/ad-landing/types";
import OfferPrice from "./OfferPrice";
import { Backdrop, Container, ENQUIRY_ID, Eyebrow } from "./parts";

/**
 * Design B hero: dark and offer-first, with the short form. The background is
 * the home page's grid and colour glows as a night-time aurora. Built for
 * social traffic that decides in seconds: on mobile the form comes right
 * after the headline and price, before any supporting points.
 */
export default function HeroB({ page }: { page: ResolvedAdPage }) {
  const { content, entry } = page;
  const { hero, offer, form, stats } = content;

  return (
    <section className="relative overflow-hidden bg-[#070B1A] text-white">
      <Backdrop variant="dark" />

      <Container className="relative pb-14 pt-10 sm:pt-14 lg:pb-20 lg:pt-16">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-8">
          <div className="lg:col-start-1 lg:row-start-1">
            <Eyebrow dark>{hero.badge}</Eyebrow>

            <h1 className="mt-6 text-[36px] font-bold leading-[1.04] tracking-[-0.04em] sm:text-5xl lg:text-[58px]">
              {hero.title} <span className="lp-highlight-dark">{hero.highlight}</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-[1.72] text-white/65 sm:text-lg">{hero.subtitle}</p>

            {offer && (
              <div className="mt-7 inline-block rounded-3xl border border-white/15 bg-white/[0.06] px-6 py-5 shadow-[0_20px_60px_-20px_var(--lp-primary)] backdrop-blur-xl">
                <OfferPrice offer={offer} dark size="lg" />
              </div>
            )}
          </div>

          <div
            id={ENQUIRY_ID}
            tabIndex={-1}
            className="scroll-mt-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
          >
            <div className="rounded-[28px] bg-gradient-to-br from-lp-accent/70 via-white/30 to-lp-primary/70 p-px shadow-[0_30px_90px_-20px_var(--lp-primary)]">
              <div className="rounded-[27px] bg-white p-6 text-slate-900 sm:p-8">
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{form.title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-500">{form.subtitle}</p>
                <div className="mt-6">
                  <AdLeadForm variant="short" service={entry.service} pageVariant={entry.variant} form={form} />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-start-1 lg:row-start-2">
            <ul className="flex flex-col gap-3">
              {hero.bullets.map((b) => (
                <li key={b} className="flex items-center gap-2.5 text-[15px] font-semibold text-white/90">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-lp-accent text-slate-950 shadow-[0_0_16px_-2px_var(--lp-accent)]">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/65">
              <span className="flex items-center gap-1" role="img" aria-label="5-star rated">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                ))}
              </span>
              <span>
                {stats
                  .slice(0, 2)
                  .map((s) => `${s.value} ${s.label.toLowerCase()}`)
                  .join(" · ")}
              </span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

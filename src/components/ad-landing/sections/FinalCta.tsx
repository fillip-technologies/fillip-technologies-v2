import { Phone } from "lucide-react";
import AdLeadForm from "../AdLeadForm";
import type { AdContact } from "@/data/ad-landing/settings";
import type { ResolvedAdPage } from "@/data/ad-landing/types";
import { Backdrop, Container, PrimaryCta, WhatsAppCta, splitHighlight } from "./parts";

/**
 * Closing call to action. A sends people back up to the form; B repeats the
 * short form here, so a visitor who scrolled to the end can act without
 * scrolling back.
 */
export default function FinalCta({ page, contact }: { page: ResolvedAdPage; contact: AdContact }) {
  const { content, entry } = page;
  const { finalCta, form } = content;
  const { lead, highlight } = splitHighlight(finalCta.title);

  if (entry.design === "a") {
    return (
      <section className="relative overflow-hidden bg-white px-5 py-16 sm:px-6 sm:py-20">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-gradient-to-br from-lp-primary via-lp-primary to-lp-primary-dark px-6 py-14 text-center text-white shadow-[0_40px_90px_-30px_var(--lp-primary)] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              maskImage: "radial-gradient(ellipse 70% 80% at 50% 50%, black 30%, transparent 100%)",
              WebkitMaskImage: "radial-gradient(ellipse 70% 80% at 50% 50%, black 30%, transparent 100%)",
            }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-24 size-80 rounded-full bg-[rgba(255,110,199,0.30)] blur-[100px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-16 size-80 rounded-full bg-lp-accent/40 blur-[100px]" />

          <h2 className="relative mx-auto max-w-3xl text-3xl font-bold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
            {finalCta.title}
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg">{finalCta.subtitle}</p>
          <div className="relative mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <PrimaryCta label={finalCta.button} tone="light" />
            <a
              href={contact.phoneTel}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-4 text-base font-bold text-white backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/15"
            >
              <Phone className="size-5" aria-hidden="true" />
              {contact.phoneDisplay}
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden bg-[#070B1A] py-16 text-white sm:py-20">
      <Backdrop variant="dark" />
      <Container className="relative">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 className="text-3xl font-bold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
              {lead} <span className="lp-highlight-dark">{highlight}</span>
            </h2>
            <p className="mt-4 max-w-lg text-base text-white/65 sm:text-lg">{finalCta.subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <WhatsAppCta dark contact={contact} />
              <a
                href={contact.phoneTel}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-4 text-base font-bold text-white backdrop-blur-xl transition hover:-translate-y-0.5"
              >
                <Phone className="size-5 text-lp-accent" aria-hidden="true" />
                Call Now
              </a>
            </div>
          </div>
          <div className="rounded-[28px] bg-gradient-to-br from-lp-accent/70 via-white/30 to-lp-primary/70 p-px shadow-[0_30px_90px_-20px_var(--lp-primary)]">
            <div className="rounded-[27px] bg-white p-6 text-slate-900 sm:p-8">
              <h3 className="text-xl font-bold tracking-tight">{form.title}</h3>
              <div className="mt-5">
                <AdLeadForm variant="short" service={entry.service} pageVariant={entry.variant} form={form} />
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

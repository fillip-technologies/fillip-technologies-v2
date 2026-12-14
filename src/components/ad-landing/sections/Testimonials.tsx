import { Quote, Star } from "lucide-react";
import type { AdDesignKey } from "@/data/ad-landing/types";
import type { AdTestimonial } from "../types";
import { Backdrop, Container, GLASS_CARD, SectionHeading, sectionPadding } from "./parts";

/**
 * Client reviews: the site-wide testimonials admins manage under
 * Testimonials, so ad pages show the same reviews as the main site.
 */
export default function Testimonials({ items, design }: { items: AdTestimonial[]; design: AdDesignKey }) {
  if (!items.length) return null;
  const shown = items.slice(0, design === "a" ? 3 : 6);

  return (
    <section className={`relative overflow-hidden bg-white ${sectionPadding(design)}`}>
      <Backdrop />
      <Container className="relative">
        <SectionHeading
          eyebrow="Testimonials"
          title="What Our Clients Say"
          subtitle="Real words from businesses we work with."
        />
      </Container>
      <ul
        className={
          design === "a"
            ? "relative mx-auto mt-12 grid max-w-6xl gap-6 px-5 sm:px-6 lg:grid-cols-3"
            : "scrollbar-none relative mt-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 sm:scroll-px-6 sm:px-6 lg:mx-auto lg:max-w-6xl"
        }
      >
        {shown.map((t, i) => (
          <li
            key={`${t.name}-${i}`}
            className={`flex flex-col p-6 ${GLASS_CARD} ${
              design === "b" ? "w-[85%] shrink-0 snap-start sm:w-[46%] lg:w-[32%]" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex gap-0.5" role="img" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                ))}
              </span>
              <Quote className="size-7 text-lp-primary/20" aria-hidden="true" />
            </div>
            <blockquote className="mt-4 line-clamp-5 flex-1 text-[15px] leading-7 text-slate-700">“{t.review}”</blockquote>
            <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-lp-primary to-lp-primary-dark text-sm font-bold text-white"
              >
                {initials(t.name)}
              </span>
              <span>
                <span className="block font-bold text-slate-900">{t.name}</span>
                <span className="block text-sm text-slate-500">{t.role}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

import Image from "next/image";
import type { AdDesignKey, AdServiceContent } from "@/data/ad-landing/types";
import { Backdrop, Container, GLASS_CARD, LIGHT_BASE, SectionHeading, sectionPadding } from "./parts";

type PortfolioContent = NonNullable<AdServiceContent["portfolio"]>;

/**
 * Work samples. Items with an `image` show it in a browser frame; items
 * without one draw a styled mockup, so the section looks finished before
 * real screenshots are added. A: grid. B: swipeable row.
 */
export default function Portfolio({ portfolio, design }: { portfolio: PortfolioContent; design: AdDesignKey }) {
  return (
    <section id="work" className={`relative scroll-mt-20 overflow-hidden ${LIGHT_BASE} ${sectionPadding(design)}`}>
      <Backdrop />
      <Container className="relative">
        <SectionHeading eyebrow="Our work" title={portfolio.title} subtitle={portfolio.subtitle} />
      </Container>

      {design === "a" ? (
        <Container className="relative">
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {portfolio.items.map((item, i) => (
              <li key={`${item.title}-${i}`}>
                <WorkCard item={item} index={i} />
              </li>
            ))}
          </ul>
        </Container>
      ) : (
        <ul className="scrollbar-none relative mt-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 sm:scroll-px-6 sm:px-6 lg:mx-auto lg:max-w-6xl">
          {portfolio.items.map((item, i) => (
            <li key={`${item.title}-${i}`} className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[31%]">
              <WorkCard item={item} index={i} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WorkCard({ item, index }: { item: PortfolioContent["items"][number]; index: number }) {
  return (
    <figure className={`overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-18px_var(--lp-primary)] ${GLASS_CARD}`}>
      <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-red-300" />
        <span className="size-2.5 rounded-full bg-amber-300" />
        <span className="size-2.5 rounded-full bg-emerald-300" />
      </div>
      <div className="relative aspect-[16/10]">
        {item.image ? (
          <Image src={item.image} alt={item.title} fill sizes="(min-width: 1024px) 360px, 80vw" className="object-cover object-top" />
        ) : item.mockup === "chat" ? (
          <ChatMockup index={index} />
        ) : item.mockup === "app" ? (
          <AppMockup index={index} />
        ) : (
          <Mockup index={index} />
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-3 px-5 py-4">
        <span className="font-bold text-slate-900">{item.title}</span>
        {item.tag && (
          <span className="shrink-0 rounded-full bg-lp-tint px-3 py-1 text-xs font-semibold text-lp-primary">{item.tag}</span>
        )}
      </figcaption>
    </figure>
  );
}

/** A chat conversation drawing, for chatbot and WhatsApp work. */
function ChatMockup({ index }: { index: number }) {
  const replies = 2 + (index % 2);
  return (
    <div aria-hidden="true" className="absolute inset-0 flex flex-col bg-lp-tint">
      <div className="flex items-center gap-2 bg-gradient-to-r from-lp-primary to-lp-primary-dark px-4 py-2.5">
        <span className="size-5 rounded-full bg-white/80" />
        <span className="h-2 w-16 rounded-full bg-white/70" />
        <span className="ml-auto size-1.5 rounded-full bg-emerald-300" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 p-4">
        <span className="h-6 w-3/5 self-end rounded-2xl rounded-br-sm bg-slate-300/80" />
        {Array.from({ length: replies }).map((_, i) => (
          <span
            key={i}
            className="h-6 rounded-2xl rounded-bl-sm bg-lp-primary"
            style={{ width: `${[70, 52, 62][i]}%` }}
          />
        ))}
        <span className="mt-1 flex gap-1.5">
          <span className="h-5 w-16 rounded-full border border-lp-primary/40 bg-white" />
          <span className="h-5 w-12 rounded-full border border-lp-primary/40 bg-white" />
        </span>
      </div>
    </div>
  );
}

/** A phone screen drawing, for mobile app work. */
function AppMockup({ index }: { index: number }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 flex items-end justify-center from-lp-primary to-lp-primary-dark pt-5 ${
        index % 2 ? "bg-gradient-to-tl" : "bg-gradient-to-br"
      }`}
    >
      <div className="h-full w-[38%] rounded-t-[1.4rem] border-4 border-b-0 border-slate-900 bg-white p-2.5">
        <span className="mx-auto block h-1.5 w-8 rounded-full bg-slate-900" />
        <span className="mt-3 block h-12 rounded-lg bg-lp-tint" />
        <span className="mt-2 grid grid-cols-2 gap-1.5">
          <span className="h-8 rounded-md bg-lp-primary/80" />
          <span className="h-8 rounded-md bg-lp-accent/70" />
          <span className="h-8 rounded-md bg-slate-200" />
          <span className="h-8 rounded-md bg-slate-200" />
        </span>
      </div>
    </div>
  );
}

/** A wireframe-style page drawing, varied by index so cards don't look alike. */
function Mockup({ index }: { index: number }) {
  const layout = index % 3;
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 from-lp-primary to-lp-primary-dark p-5 ${
        index % 2 ? "bg-gradient-to-tl" : "bg-gradient-to-br"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="h-2.5 w-14 rounded-full bg-white/70" />
        <span className="flex gap-1.5">
          <span className="h-2 w-6 rounded-full bg-white/35" />
          <span className="h-2 w-6 rounded-full bg-white/35" />
          <span className="h-2 w-6 rounded-full bg-white/35" />
        </span>
      </div>
      {layout === 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="block h-3 w-full rounded-full bg-white/85" />
            <span className="block h-3 w-3/4 rounded-full bg-white/85" />
            <span className="block h-2 w-full rounded-full bg-white/35" />
            <span className="block h-2 w-5/6 rounded-full bg-white/35" />
            <span className="mt-3 block h-5 w-20 rounded-md bg-lp-accent" />
          </div>
          <div className="rounded-lg bg-white/20" />
        </div>
      )}
      {layout === 1 && (
        <div className="mt-6 text-center">
          <span className="mx-auto block h-3 w-2/3 rounded-full bg-white/85" />
          <span className="mx-auto mt-2 block h-2 w-1/2 rounded-full bg-white/35" />
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <span className="h-12 rounded-lg bg-white/25" />
            <span className="h-12 rounded-lg bg-white/25" />
            <span className="h-12 rounded-lg bg-white/25" />
          </div>
        </div>
      )}
      {layout === 2 && (
        <div className="mt-5 grid grid-cols-[1fr_2fr] gap-3">
          <div className="space-y-2 rounded-lg bg-white/15 p-2.5">
            <span className="block h-2 w-full rounded-full bg-white/50" />
            <span className="block h-2 w-3/4 rounded-full bg-white/50" />
            <span className="block h-2 w-5/6 rounded-full bg-white/50" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <span className="h-10 rounded-lg bg-white/25" />
            <span className="h-10 rounded-lg bg-white/25" />
            <span className="h-10 rounded-lg bg-white/25" />
            <span className="h-10 rounded-lg bg-lp-accent/70" />
          </div>
        </div>
      )}
    </div>
  );
}

import Image from "next/image";
import type { AdDesignKey } from "@/data/ad-landing/types";
import type { AdLogo } from "../types";

/**
 * Scrolling row of client logos. The logos are the ones admins manage for the
 * home page ("Our Clients"), so this stays in sync with the main site.
 */
export default function LogosStrip({ logos, design }: { logos: AdLogo[]; design: AdDesignKey }) {
  if (!logos.length) return null;
  // Rendered twice so the -50% marquee loops without a gap.
  const loop = [...logos, ...logos];

  return (
    <section
      aria-label="Our clients"
      className={`border-y border-slate-900/[0.05] bg-white ${design === "b" ? "py-8" : "py-10"}`}
    >
      <p className="flex items-center justify-center gap-4 px-5 text-center text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">
        <span aria-hidden="true" className="hidden h-px w-16 bg-gradient-to-r from-transparent to-slate-300 sm:block" />
        Trusted by 1000+ businesses, hospitals &amp; institutions
        <span aria-hidden="true" className="hidden h-px w-16 bg-gradient-to-l from-transparent to-slate-300 sm:block" />
      </p>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <ul className="animate-marquee-2x hover-pause flex w-max items-center gap-12 motion-reduce:animate-none">
          {loop.map((logo, i) => (
            <li key={`${logo.image}-${i}`} aria-hidden={i >= logos.length} className="relative h-12 w-32 shrink-0">
              <Image
                src={logo.image}
                alt={i < logos.length ? logo.alt : ""}
                fill
                sizes="128px"
                className="object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import Image from "next/image";
import { Phone } from "lucide-react";
import type { AdContact } from "@/data/ad-landing/settings";
import type { AdDesignKey, AdSectionKey } from "@/data/ad-landing/types";
import { ENQUIRY_ID, GRADIENT_BUTTON } from "./parts";

/** In-page links shown in design A's header, when that section is on the page. */
const NAV: { section: AdSectionKey; id: string; label: string }[] = [
  { section: "benefits", id: "services", label: "Services" },
  { section: "portfolio", id: "work", label: "Our Work" },
  { section: "packages", id: "pricing", label: "Pricing" },
  { section: "process", id: "process", label: "Process" },
  { section: "faq", id: "faq", label: "FAQs" },
];

/**
 * Ad page header. Deliberately not the site <Navbar />: paid visitors should
 * act on this page, so there are no menus and the logo doesn't link away.
 * Links only move down the page.
 */
export default function AdHeader({
  design,
  sections,
  ctaLabel,
  contact,
}: {
  design: AdDesignKey;
  sections: AdSectionKey[];
  ctaLabel: string;
  contact: AdContact;
}) {
  if (design === "b") {
    return (
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070B1A]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
          <Image
            src="/images/Fillip-logo-white-trim.png"
            alt="Fillip Technologies"
            width={203}
            height={30}
            priority
            className="h-7 w-auto sm:h-8"
          />
          <a
            href={contact.phoneTel}
            className="inline-flex items-center gap-2 rounded-full bg-lp-accent px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
          >
            <Phone className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{contact.phoneDisplay}</span>
            <span className="sm:hidden">Call Now</span>
          </a>
        </div>
      </header>
    );
  }

  const links = NAV.filter((n) => sections.includes(n.section));
  return (
    <header className="sticky top-0 z-50 border-b border-white/70 bg-white/70 shadow-[0_10px_30px_-20px_rgba(15,23,42,0.25)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:h-[72px]">
        <Image
          src="/images/logo/fillip-technologies.png"
          alt="Fillip Technologies"
          width={200}
          height={30}
          priority
          className="h-7 w-auto sm:h-8"
        />
        <nav aria-label="Page sections" className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <a key={l.id} href={`#${l.id}`} className="text-sm font-medium text-slate-600 transition hover:text-lp-primary">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a
            href={contact.phoneTel}
            className="hidden items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-lp-primary md:inline-flex"
          >
            <Phone className="size-4 text-lp-primary" aria-hidden="true" />
            {contact.phoneDisplay}
          </a>
          <a
            href={`#${ENQUIRY_ID}`}
            className={`inline-flex items-center rounded-full px-4 py-2.5 text-sm font-bold transition hover:-translate-y-0.5 sm:px-5 ${GRADIENT_BUTTON}`}
          >
            {ctaLabel}
          </a>
        </div>
      </div>
    </header>
  );
}

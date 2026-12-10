import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import LeadConversion from "@/components/ad-landing/LeadConversion";
import AdFooter from "@/components/ad-landing/sections/AdFooter";
import { Backdrop, LIGHT_BASE } from "@/components/ad-landing/sections/parts";
import { getAdService } from "@/data/ad-landing/pages";
import { adContact, safeTrackingIds } from "@/data/ad-landing/settings";
import { getAdSettings } from "@/server/ad-landing/settings";

export const metadata: Metadata = {
  title: { absolute: "Thank You | Fillip Technologies" },
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ service?: string }> };

/**
 * Where every ad page form lands after a successful submit. Ad platforms can
 * also count a conversion on this URL, as a fallback to the events fired by
 * <LeadConversion />.
 */
export default async function AdThankYouPage({ searchParams }: Props) {
  const { service: serviceKey } = await searchParams;
  const service = serviceKey ? getAdService(serviceKey) : null;
  const settings = await getAdSettings();
  const contact = adContact(settings);
  const { googleAdsId, googleAdsLeadLabel } = safeTrackingIds(settings);
  const theme = service?.theme ?? { primary: "#0242A2", primaryDark: "#01306F", accent: "#0EA5E9", tint: "#EFF5FF" };
  const themeVars = {
    "--lp-primary": theme.primary,
    "--lp-primary-dark": theme.primaryDark,
    "--lp-accent": theme.accent,
    "--lp-tint": theme.tint,
  } as CSSProperties;

  return (
    <div style={themeVars} className={`relative flex min-h-screen flex-col overflow-hidden text-slate-900 ${LIGHT_BASE}`}>
      <Backdrop variant="hero" />
      <LeadConversion googleAdsId={googleAdsId} googleAdsLeadLabel={googleAdsLeadLabel} />
      <header className="relative border-b border-white/70 bg-white/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-5 sm:px-6">
          <Image
            src="/images/logo/fillip-technologies.png"
            alt="Fillip Technologies"
            width={200}
            height={30}
            priority
            className="h-7 w-auto sm:h-8"
          />
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center px-5 py-16 sm:px-6">
        <div className="w-full max-w-xl rounded-[28px] border border-white/80 bg-white/80 p-8 text-center shadow-[0_30px_80px_-20px_rgba(15,23,42,0.25)] backdrop-blur-xl sm:p-12">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-9" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">Thank you!</h1>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">
            We&apos;ve received your details{service ? ` for ${service.name.toLowerCase()}` : ""}. Our team will
            call you shortly to understand your needs.
          </p>
          <p className="mt-6 text-sm font-semibold text-slate-500">Want a faster reply?</p>
          <div className="mt-3 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 font-bold text-white transition hover:brightness-105"
            >
              <FaWhatsapp className="size-5" aria-hidden="true" />
              WhatsApp Us
            </a>
            <a
              href={contact.phoneTel}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3.5 font-bold text-slate-900 transition hover:border-lp-primary/40"
            >
              <Phone className="size-5 text-lp-primary" aria-hidden="true" />
              {contact.phoneDisplay}
            </a>
          </div>
          <Link href="/" className="mt-8 inline-block text-sm font-semibold text-lp-primary hover:underline">
            Explore Fillip Technologies →
          </Link>
        </div>
      </main>

      <AdFooter />
    </div>
  );
}

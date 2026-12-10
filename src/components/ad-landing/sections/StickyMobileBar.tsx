import { Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import type { AdContact } from "@/data/ad-landing/settings";
import { ENQUIRY_ID, GRADIENT_BUTTON } from "./parts";

/** Bottom bar on phones: call, WhatsApp, or jump to the form from anywhere. */
export default function StickyMobileBar({ ctaLabel, contact }: { ctaLabel: string; contact: AdContact }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/70 bg-white/85 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:hidden">
      <div className="grid grid-cols-[auto_auto_1fr] gap-2">
        <a
          href={contact.phoneTel}
          aria-label="Call us"
          className="flex size-12 items-center justify-center rounded-full border border-slate-200 bg-white text-lp-primary"
        >
          <Phone className="size-5" aria-hidden="true" />
        </a>
        <a
          href={contact.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white"
        >
          <FaWhatsapp className="size-6" aria-hidden="true" />
        </a>
        <a
          href={`#${ENQUIRY_ID}`}
          className={`flex h-12 items-center justify-center rounded-full px-4 text-[15px] font-bold ${GRADIENT_BUTTON}`}
        >
          {ctaLabel}
        </a>
      </div>
    </div>
  );
}

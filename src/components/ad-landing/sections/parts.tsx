import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import type { AdContact } from "@/data/ad-landing/settings";
import type { AdDesignKey } from "@/data/ad-landing/types";

/** Anchor of the lead form. Every "get a quote" button on the page scrolls here. */
export const ENQUIRY_ID = "get-started";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-6 ${className}`}>{children}</div>;
}

/** Vertical rhythm differs per design: A is roomy, B is tighter. */
export function sectionPadding(design: AdDesignKey) {
  return design === "a" ? "py-16 sm:py-20 lg:py-24" : "py-14 sm:py-16 lg:py-20";
}

/** Light background of the home page hero: soft white-to-blush base. */
export const LIGHT_BASE = "bg-[linear-gradient(135deg,#f6f8fc_0%,#fbfdff_42%,#fff6fb_100%)]";

function gridStyle(dark: boolean, size: number): CSSProperties {
  const line = dark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.045)";
  return {
    backgroundImage: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
    backgroundSize: `${size}px ${size}px`,
    maskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, black 30%, transparent 100%)",
    WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, black 30%, transparent 100%)",
  };
}

/**
 * Decorative background in the home page's style: a faint grid plus soft
 * colour glows (the home page's pink / blue / cyan / violet, blended with the
 * page's theme colour). Place inside a `relative overflow-hidden` section.
 *
 * - "hero": the full home-page hero mesh.
 * - "soft": a quieter version for body sections.
 * - "dark": the same palette as an aurora on a dark section.
 */
export function Backdrop({ variant = "soft" }: { variant?: "hero" | "soft" | "dark" }) {
  if (variant === "dark") {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0" style={gridStyle(true, 56)} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,110,199,0.16),transparent_32%),radial-gradient(circle_at_80%_15%,rgba(78,143,255,0.20),transparent_34%),radial-gradient(circle_at_70%_85%,rgba(42,221,245,0.14),transparent_34%)]" />
        <div className="absolute -top-48 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-lp-primary/40 blur-[140px]" />
        <div className="absolute -bottom-40 -right-24 size-[420px] rounded-full bg-lp-accent/20 blur-[130px]" />
      </div>
    );
  }

  const hero = variant === "hero";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`absolute inset-0 ${hero ? "opacity-70" : "opacity-60"}`} style={gridStyle(false, hero ? 64 : 48)} />
      {hero ? (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_17%_22%,rgba(255,110,199,0.18),transparent_28%),radial-gradient(circle_at_74%_18%,rgba(78,143,255,0.20),transparent_30%),radial-gradient(circle_at_83%_60%,rgba(42,221,245,0.18),transparent_31%),radial-gradient(circle_at_44%_80%,rgba(147,97,255,0.12),transparent_32%)]" />
          <div className="absolute -right-32 -top-40 size-[560px] rounded-full bg-lp-primary/15 blur-[140px]" />
          <div className="absolute -left-24 top-1/4 size-[420px] rounded-full bg-lp-accent/15 blur-[130px]" />
          <div className="absolute inset-x-[8%] top-0 h-px bg-gradient-to-r from-transparent via-lp-primary/25 to-transparent" />
        </>
      ) : (
        <>
          <div className="absolute -left-40 top-10 size-[420px] rounded-full bg-lp-primary/10 blur-[120px]" />
          <div className="absolute -right-32 bottom-0 size-[380px] rounded-full bg-[rgba(255,110,199,0.10)] blur-[120px]" />
        </>
      )}
    </div>
  );
}

/** Small pill label above headlines, glassy like the home page's badge. */
export function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.22em] backdrop-blur-xl ${
        dark
          ? "border-white/15 bg-white/10 text-white"
          : "border-lp-primary/15 bg-white/60 text-lp-primary shadow-[0_14px_40px_-12px_rgba(15,23,42,0.18)]"
      }`}
    >
      <span className="size-1.5 rounded-full bg-lp-accent shadow-[0_0_10px_var(--lp-accent)]" aria-hidden="true" />
      {children}
    </span>
  );
}

/** Splits a heading so its last word or two can carry the gradient highlight. */
export function splitHighlight(text: string): { lead: string; highlight: string } {
  const words = text.trim().split(/\s+/);
  const count = words.length > 4 ? 2 : 1;
  const at = Math.max(words.length - count, 1);
  return { lead: words.slice(0, at).join(" "), highlight: words.slice(at).join(" ") };
}

export function SectionHeading({
  title,
  subtitle,
  eyebrow,
  dark = false,
  align = "center",
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  dark?: boolean;
  align?: "center" | "left";
}) {
  const { lead, highlight } = splitHighlight(title);
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && (
        <div className="mb-5">
          <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
        </div>
      )}
      <h2
        className={`text-[30px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[40px] lg:text-[44px] ${
          dark ? "text-white" : "text-slate-900"
        }`}
      >
        {lead}{" "}
        <span className={dark ? "lp-highlight-dark" : "lp-highlight"}>{highlight}</span>
      </h2>
      {subtitle && (
        <p className={`mt-4 text-base leading-7 sm:text-lg ${dark ? "text-white/70" : "text-slate-500"}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

/** Pill button with the theme gradient and a soft glow. */
export const GRADIENT_BUTTON =
  "bg-gradient-to-r from-lp-primary to-lp-primary-dark text-white shadow-[0_18px_40px_-14px_var(--lp-primary)] hover:shadow-[0_22px_48px_-12px_var(--lp-primary)]";

/** Button that scrolls to the lead form. `light` is for coloured backgrounds. */
export function PrimaryCta({ label, tone = "solid" }: { label: string; tone?: "solid" | "light" }) {
  return (
    <a
      href={`#${ENQUIRY_ID}`}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-base font-bold transition hover:-translate-y-0.5 ${
        tone === "solid" ? GRADIENT_BUTTON : "bg-white text-lp-primary shadow-lg shadow-black/20 hover:bg-lp-tint"
      }`}
    >
      {label}
      <ArrowRight className="size-5" aria-hidden="true" />
    </a>
  );
}

export function WhatsAppCta({ contact, dark = false }: { contact: AdContact; dark?: boolean }) {
  return (
    <a
      href={contact.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2.5 rounded-full border px-7 py-4 text-base font-bold backdrop-blur-xl transition hover:-translate-y-0.5 ${
        dark
          ? "border-white/20 bg-white/5 text-white hover:border-[#25D366]/60"
          : "border-white/80 bg-white/60 text-slate-900 shadow-[0_18px_45px_-18px_rgba(15,23,42,0.25)] hover:border-[#25D366]/60 hover:bg-white/85"
      }`}
    >
      <FaWhatsapp className="size-5 text-[#25D366]" aria-hidden="true" />
      Chat on WhatsApp
    </a>
  );
}

/** Card surface used across sections: white glass with a soft shadow. */
export const GLASS_CARD =
  "rounded-2xl border border-white/80 bg-white/75 shadow-[0_15px_50px_-12px_rgba(15,23,42,0.10)] ring-1 ring-slate-900/[0.04]";

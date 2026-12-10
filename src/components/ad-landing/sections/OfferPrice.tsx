import { CalendarDays } from "lucide-react";
import type { AdOffer } from "@/data/ad-landing/types";

/** The offer price block used in both heroes. */
export default function OfferPrice({
  offer,
  dark = false,
  size = "md",
}: {
  offer: AdOffer;
  dark?: boolean;
  size?: "md" | "lg";
}) {
  return (
    <div>
      {offer.label && (
        <p className={`mb-1.5 text-xs font-bold uppercase tracking-[0.16em] ${dark ? "text-white/60" : "text-slate-500"}`}>
          {offer.label}
        </p>
      )}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {offer.regularPrice && (
          <span
            className={`text-lg font-semibold line-through decoration-2 ${
              dark ? "text-white/40 decoration-white/40" : "text-slate-400 decoration-slate-400"
            }`}
          >
            {offer.regularPrice}
          </span>
        )}
        <span
          className={`font-bold leading-none tracking-[-0.04em] ${
            size === "lg" ? "text-5xl sm:text-6xl" : "text-4xl sm:text-[44px]"
          } ${dark ? "text-lp-accent" : "lp-highlight"}`}
        >
          {offer.price}
        </span>
        {offer.per && (
          <span className={`text-lg font-semibold ${dark ? "text-white/80" : "text-slate-700"}`}>{offer.per}</span>
        )}
        {offer.badge && (
          <span className="self-center rounded-full bg-lp-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-slate-950">
            {offer.badge}
          </span>
        )}
      </div>
      {offer.note && <p className={`mt-2 text-sm ${dark ? "text-white/55" : "text-slate-500"}`}>{offer.note}</p>}
      {offer.validity && (
        <p className={`mt-2 inline-flex items-center gap-1.5 text-sm font-medium ${dark ? "text-white/70" : "text-slate-600"}`}>
          <CalendarDays className="size-4 text-lp-accent" aria-hidden="true" />
          {offer.validity}
        </p>
      )}
    </div>
  );
}

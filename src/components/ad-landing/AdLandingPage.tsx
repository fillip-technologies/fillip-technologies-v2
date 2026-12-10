import type { CSSProperties } from "react";
import type { AdDesignKey, ResolvedAdPage } from "@/data/ad-landing/types";
import DesignA from "./designs/DesignA";
import DesignB from "./designs/DesignB";
import { AdPreviewProvider } from "./preview";
import type { AdSharedData } from "./types";

/** Design key → layout. A new design is a new component plus one line here. */
const DESIGNS: Record<AdDesignKey, typeof DesignA> = {
  a: DesignA,
  b: DesignB,
};

/** Renders one ad page in its design, with its theme applied. */
export default function AdLandingPage({
  page,
  shared,
  preview = false,
}: {
  page: ResolvedAdPage;
  shared: AdSharedData;
  /** Admin preview: forms don't submit. */
  preview?: boolean;
}) {
  const Design = DESIGNS[page.entry.design];
  const { theme } = page.content;
  const themeVars = {
    "--lp-primary": theme.primary,
    "--lp-primary-dark": theme.primaryDark,
    "--lp-accent": theme.accent,
    "--lp-tint": theme.tint,
  } as CSSProperties;

  const body = (
    // Bottom padding on phones keeps the sticky call/WhatsApp bar from
    // covering the footer.
    <div style={themeVars} className="min-h-screen scroll-smooth bg-white pb-[76px] text-slate-900 lg:pb-0">
      <Design page={page} shared={shared} />
    </div>
  );
  return preview ? <AdPreviewProvider>{body}</AdPreviewProvider> : body;
}

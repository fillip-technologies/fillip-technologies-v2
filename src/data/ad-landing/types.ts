/**
 * Types for the paid-ads landing pages (/lp/<service>/<variant>).
 *
 * The model has three layers:
 *   - a DESIGN (a | b) is a layout, written once in code
 *     (src/components/ad-landing/designs);
 *   - a SERVICE is plain content: one file per service in ./services;
 *   - an AD PAGE picks a service + a design and can override a few fields
 *     (headline, offer, theme, section order) for one campaign. Ad pages live
 *     in the database (collection "ad_pages") and are managed from
 *     Admin → Ad Pages; ./pages.ts holds the starter set.
 *
 * Overrides are stored as JSON, so keep these shapes serialisable: plain
 * strings, numbers and arrays only.
 */

export type AdDesignKey = "a" | "b";

/** Icons a content file may name. Mapped to lucide icons in the components. */
export type AdIconKey =
  | "layout"
  | "smartphone"
  | "search"
  | "zap"
  | "message"
  | "shield"
  | "trendingUp"
  | "megaphone"
  | "palette"
  | "target"
  | "barChart"
  | "users"
  | "clock"
  | "headphones"
  | "sparkles"
  | "badgeCheck";

/** Body sections a page can show, in any order. Hero and footer are fixed. */
export type AdSectionKey =
  | "logos"
  | "stats"
  | "benefits"
  | "portfolio"
  | "packages"
  | "process"
  | "whyUs"
  | "testimonials"
  | "faq"
  | "finalCta";

/** Page colours, as hex values. Applied as CSS variables on the page root. */
export type AdTheme = {
  /** Buttons, highlights, icons. */
  primary: string;
  /** Hover state and dark surfaces. */
  primaryDark: string;
  /** Second highlight colour (offer price, badges). */
  accent: string;
  /** Very light tint for section backgrounds. */
  tint: string;
};

export type AdOffer = {
  /** Small line above the price, e.g. "Starting at" or "Diwali price". */
  label: string;
  price: string;
  /** Struck-through price shown before the offer price. */
  regularPrice?: string;
  /** Suffix after the price, e.g. "/month". */
  per?: string;
  /** Pill next to the price, e.g. "60% OFF". */
  badge?: string;
  /** Small print under the price, e.g. "One-time · GST extra". */
  note?: string;
  validity?: string;
};

/** One work sample in the "Our work" section. */
export type AdPortfolioItem = {
  title: string;
  /** Small pill next to the title, e.g. "Healthcare". Optional. */
  tag: string;
  /** Screenshot URL: a Cloudinary upload or a /public path. */
  image?: string;
  /** Drawing shown when there is no image: a web page ("website", the
   * default), a chat conversation ("chat") or a phone screen ("app"). */
  mockup?: "website" | "chat" | "app";
};

export type AdServiceContent = {
  /** URL segment and lead tag, e.g. "website-designing". */
  key: string;
  /** Human name, e.g. "Website Design". */
  name: string;
  /** Where a paused page sends visitors, so a still-running ad never 404s. */
  fallbackUrl: string;
  theme: AdTheme;
  seo: { title: string; description: string };
  hero: {
    badge: string;
    title: string;
    /** Second part of the headline, drawn in the theme colour. */
    highlight: string;
    subtitle: string;
    bullets: string[];
    primaryCta: string;
  };
  /** Leave out to run the page without a price ("free consultation" pages). */
  offer?: AdOffer;
  form: {
    title: string;
    subtitle: string;
    needLabel: string;
    needOptions: string[];
    submitLabel: string;
  };
  stats: { value: string; label: string }[];
  benefits: {
    title: string;
    subtitle: string;
    items: { icon: AdIconKey; title: string; description: string }[];
  };
  portfolio?: {
    title: string;
    subtitle: string;
    items: AdPortfolioItem[];
  };
  packages?: {
    title: string;
    subtitle: string;
    note?: string;
    items: {
      name: string;
      /** Small line above the price, e.g. "Starting at". */
      priceLabel?: string;
      price: string;
      per?: string;
      bestFor: string;
      features: string[];
      featured?: boolean;
    }[];
  };
  process: {
    title: string;
    subtitle: string;
    steps: { title: string; description: string }[];
  };
  whyUs: {
    title: string;
    subtitle: string;
    items: { icon: AdIconKey; title: string; description: string }[];
  };
  faq: { question: string; answer: string }[];
  finalCta: { title: string; subtitle: string; button: string };
  /** Default section order for each design. A page can override it. */
  sections: Record<AdDesignKey, AdSectionKey[]>;
};

/** Fields one ad page may change on top of its service's content. */
export type AdPageOverrides = {
  theme?: Partial<AdTheme>;
  seo?: Partial<AdServiceContent["seo"]>;
  hero?: Partial<AdServiceContent["hero"]>;
  /** `null` hides the service's default offer on this page. */
  offer?: AdOffer | null;
  form?: Partial<AdServiceContent["form"]>;
  finalCta?: Partial<AdServiceContent["finalCta"]>;
  /** "Our work" heading, and with `items` set, this page's own samples. */
  portfolio?: Partial<NonNullable<AdServiceContent["portfolio"]>>;
  sections?: AdSectionKey[];
};

export type AdPageEntry = {
  /** Database id. Absent on the built-in starter pages. */
  id?: string;
  /** Service key, e.g. "website-designing". */
  service: string;
  /** Last URL segment: "a", "b", or a campaign name such as "diwali". */
  variant: string;
  design: AdDesignKey;
  /** "paused" redirects visitors to the service's fallbackUrl. */
  status: "live" | "paused";
  /** Internal name, for people only. */
  label?: string;
  overrides?: AdPageOverrides;
};

/** An ad page with its service content and overrides merged. */
export type ResolvedAdPage = {
  entry: AdPageEntry;
  path: string;
  content: AdServiceContent;
  sections: AdSectionKey[];
};

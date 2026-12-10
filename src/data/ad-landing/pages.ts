import { aiSolutions } from "./services/ai-solutions";
import { allServices } from "./services/all-services";
import { digitalMarketing } from "./services/digital-marketing";
import { websiteDesigning } from "./services/website-designing";
import type {
  AdDesignKey,
  AdPageEntry,
  AdPageOverrides,
  AdSectionKey,
  AdServiceContent,
  ResolvedAdPage,
} from "./types";

/**
 * Services and helpers for the ad landing pages (/lp/<service>/<slug>).
 *
 * The pages themselves live in the database and are managed from
 * Admin → Ad Pages (see src/server/ad-landing/pages.ts). This file holds what
 * stays in code: the service content, and the starter pages created the first
 * time the database has none (each service on each design).
 *
 * To add a service: create its file in ./services and add it to AD_SERVICES,
 * then create its pages from the admin.
 */
export const AD_SERVICES: AdServiceContent[] = [
  websiteDesigning, // first URL segment: /lp/website-designing/...
  digitalMarketing, // /lp/digital-marketing/...
  allServices, // /lp/all-services/...
  aiSolutions, // /lp/ai-solutions/...
];

export const AD_DESIGNS: AdDesignKey[] = ["a", "b"];

/** Starter pages: /lp/<service>/a and /lp/<service>/b for every service. */
export const STARTER_AD_PAGES: AdPageEntry[] = AD_SERVICES.flatMap((service) =>
  AD_DESIGNS.map((design) => ({
    service: service.key,
    variant: design,
    design,
    status: "live" as const,
    label: `${service.name} – Design ${design.toUpperCase()}`,
  }))
);

/** Lowercase words joined by dashes, e.g. "diwali-offer". */
export const AD_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const AD_SLUG_MAX = 60;

export function getAdService(key: string): AdServiceContent | null {
  return AD_SERVICES.find((s) => s.key === key) ?? null;
}

export function adPagePath(service: string, slug: string): string {
  return `/lp/${service}/${slug}`;
}

function mergeContent(base: AdServiceContent, o?: AdPageOverrides): AdServiceContent {
  if (!o) return base;
  return {
    ...base,
    theme: { ...base.theme, ...o.theme },
    seo: { ...base.seo, ...o.seo },
    hero: { ...base.hero, ...o.hero },
    offer: o.offer === null ? undefined : (o.offer ?? base.offer),
    form: { ...base.form, ...o.form },
    finalCta: { ...base.finalCta, ...o.finalCta },
    portfolio: o.portfolio
      ? {
          title: o.portfolio.title ?? base.portfolio?.title ?? "Our Work",
          subtitle: o.portfolio.subtitle ?? base.portfolio?.subtitle ?? "",
          items: o.portfolio.items ?? base.portfolio?.items ?? [],
        }
      : base.portfolio,
  };
}

/** Drop sections whose content the service doesn't have. */
function availableSections(content: AdServiceContent, sections: AdSectionKey[]): AdSectionKey[] {
  return sections.filter((key) => {
    if (key === "portfolio") return Boolean(content.portfolio?.items.length);
    if (key === "packages") return Boolean(content.packages?.items.length);
    if (key === "faq") return content.faq.length > 0;
    return true;
  });
}

/** Merge a page's overrides into its service content. Null when the page names
 * a service that no longer exists in code. */
export function resolveAdPage(entry: AdPageEntry): ResolvedAdPage | null {
  const base = getAdService(entry.service);
  if (!base) return null;

  const content = mergeContent(base, entry.overrides);
  const sections = availableSections(
    content,
    entry.overrides?.sections?.length ? entry.overrides.sections : base.sections[entry.design]
  );
  return { entry, path: adPagePath(entry.service, entry.variant), content, sections };
}

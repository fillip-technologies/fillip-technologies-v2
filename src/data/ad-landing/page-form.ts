import { AD_SLUG_MAX, AD_SLUG_PATTERN } from "./pages";
import type {
  AdDesignKey,
  AdOffer,
  AdPageOverrides,
  AdPortfolioItem,
  AdSectionKey,
  AdTheme,
} from "./types";

/**
 * The admin editor's form for one ad page, and its conversion to and from the
 * overrides stored in the database.
 *
 * In the form every text field is a string: an empty string means "use the
 * service's default", so only the fields someone actually changed are stored.
 */

export const AD_DESIGN_INFO: Record<AdDesignKey, { name: string; hint: string }> = {
  a: { name: "Design A", hint: "Light. Full enquiry form, packages and process." },
  b: { name: "Design B", hint: "Dark top. Short form, made around the offer." },
};

export const AD_SECTION_LABELS: Record<AdSectionKey, string> = {
  logos: "Client logos",
  stats: "Numbers band",
  benefits: "What you get",
  portfolio: "Our work",
  packages: "Pricing packages",
  process: "How it works",
  whyUs: "Why Fillip",
  testimonials: "Testimonials",
  faq: "FAQs",
  finalCta: "Final call to action",
};

export const AD_SECTION_KEYS = Object.keys(AD_SECTION_LABELS) as AdSectionKey[];

type Strings<T> = { [K in keyof T]-?: string };

export type AdMockup = NonNullable<AdPortfolioItem["mockup"]>;

export const AD_MOCKUP_LABELS: Record<AdMockup, string> = {
  website: "Website drawing",
  chat: "Chat drawing",
  app: "Phone app drawing",
};

/** One "Our work" sample in the form. */
export type AdWorkItemForm = { title: string; tag: string; image: string; mockup: AdMockup };

export const AD_WORK_MAX_ITEMS = 9;

/** Image URLs the page can show: Cloudinary uploads (what the admin upload
 * returns) or files in /public. Other hosts aren't allowed by next/image. */
export const AD_IMAGE_URL_PATTERN = /^(\/[^\s]*|https:\/\/res\.cloudinary\.com\/[^\s]+)$/;

export function toWorkItemForm(item: AdPortfolioItem): AdWorkItemForm {
  return { title: item.title, tag: item.tag ?? "", image: item.image ?? "", mockup: item.mockup ?? "website" };
}

export type AdPageForm = {
  label: string;
  slug: string;
  design: AdDesignKey;
  status: "live" | "paused";
  hero: { badge: string; title: string; highlight: string; subtitle: string; primaryCta: string };
  /** One bullet per line. Empty: the service's bullets. */
  bullets: string;
  /** default: the service's offer; custom: the fields below; hide: no offer. */
  offerMode: "default" | "custom" | "hide";
  offer: Strings<AdOffer>;
  theme: Strings<AdTheme>;
  form: { title: string; subtitle: string; submitLabel: string };
  finalCta: { title: string; subtitle: string; button: string };
  /** "Our work" heading. */
  portfolio: { title: string; subtitle: string };
  /** default: the service's samples; custom: `workItems`. */
  workMode: "default" | "custom";
  workItems: AdWorkItemForm[];
  seo: { title: string; description: string };
  /** default: the design's own section list; custom: `sections`, in order. */
  sectionsMode: "default" | "custom";
  sections: AdSectionKey[];
};

const EMPTY_OFFER: Strings<AdOffer> = {
  label: "",
  price: "",
  regularPrice: "",
  per: "",
  badge: "",
  note: "",
  validity: "",
};

/** Build the editor form from a page's stored fields. */
export function toAdPageForm(page: {
  label: string;
  variant: string;
  design: AdDesignKey;
  status: "live" | "paused";
  overrides: AdPageOverrides;
}): AdPageForm {
  const o = page.overrides;
  return {
    label: page.label,
    slug: page.variant,
    design: page.design,
    status: page.status,
    hero: {
      badge: o.hero?.badge ?? "",
      title: o.hero?.title ?? "",
      highlight: o.hero?.highlight ?? "",
      subtitle: o.hero?.subtitle ?? "",
      primaryCta: o.hero?.primaryCta ?? "",
    },
    bullets: (o.hero?.bullets ?? []).join("\n"),
    offerMode: o.offer === null ? "hide" : o.offer ? "custom" : "default",
    offer: { ...EMPTY_OFFER, ...(o.offer ?? {}) },
    theme: {
      primary: o.theme?.primary ?? "",
      primaryDark: o.theme?.primaryDark ?? "",
      accent: o.theme?.accent ?? "",
      tint: o.theme?.tint ?? "",
    },
    form: {
      title: o.form?.title ?? "",
      subtitle: o.form?.subtitle ?? "",
      submitLabel: o.form?.submitLabel ?? "",
    },
    finalCta: {
      title: o.finalCta?.title ?? "",
      subtitle: o.finalCta?.subtitle ?? "",
      button: o.finalCta?.button ?? "",
    },
    portfolio: { title: o.portfolio?.title ?? "", subtitle: o.portfolio?.subtitle ?? "" },
    workMode: o.portfolio?.items ? "custom" : "default",
    workItems: (o.portfolio?.items ?? []).map(toWorkItemForm),
    seo: { title: o.seo?.title ?? "", description: o.seo?.description ?? "" },
    sectionsMode: o.sections?.length ? "custom" : "default",
    sections: o.sections ?? [],
  };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Trimmed text, or undefined when empty. Too-long text is an error. */
function pick(value: unknown, max: number, field: string, errors: string[]): string | undefined {
  const v = String(value ?? "").trim();
  if (!v) return undefined;
  if (v.length > max) errors.push(`${field} is too long (max ${max} characters).`);
  return v;
}

/** Only the keys with a value, or undefined when none have one. */
function compact<T extends Record<string, unknown>>(obj: T): Partial<T> | undefined {
  const out = Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
  return Object.keys(out).length ? out : undefined;
}

export type CleanAdPageForm = {
  label: string;
  slug: string;
  design: AdDesignKey;
  status: "live" | "paused";
  overrides: AdPageOverrides;
};

/** Validate the form and turn it into what is stored. */
export function cleanAdPageForm(
  form: AdPageForm
): { ok: true; value: CleanAdPageForm } | { ok: false; message: string } {
  const errors: string[] = [];

  const slug = String(form.slug ?? "").trim().toLowerCase();
  if (!slug) errors.push("Enter the URL name.");
  else if (!AD_SLUG_PATTERN.test(slug) || slug.length > AD_SLUG_MAX) {
    errors.push(
      `URL name can use only small letters, numbers and dashes (e.g. "diwali-offer"), up to ${AD_SLUG_MAX} characters.`
    );
  }
  const design: AdDesignKey = form.design === "b" ? "b" : "a";
  const status = form.status === "paused" ? "paused" : "live";

  const hero = compact({
    badge: pick(form.hero?.badge, 80, "Badge", errors),
    title: pick(form.hero?.title, 160, "Headline", errors),
    highlight: pick(form.hero?.highlight, 120, "Highlighted words", errors),
    subtitle: pick(form.hero?.subtitle, 400, "Sub-headline", errors),
    primaryCta: pick(form.hero?.primaryCta, 40, "Button text", errors),
    bullets: (() => {
      const lines = String(form.bullets ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 8) errors.push("Use at most 8 bullet points.");
      if (lines.some((l) => l.length > 120)) errors.push("Each bullet point can be up to 120 characters.");
      return lines.length ? lines : undefined;
    })(),
  });

  let offer: AdOffer | null | undefined;
  if (form.offerMode === "hide") offer = null;
  else if (form.offerMode === "custom") {
    const price = pick(form.offer?.price, 40, "Offer price", errors);
    if (!price) errors.push("Enter the offer price, or choose “Service default” or “No price”.");
    offer = {
      label: pick(form.offer?.label, 60, "Price label", errors) ?? "",
      price: price ?? "",
      ...compact({
        regularPrice: pick(form.offer?.regularPrice, 40, "Old price", errors),
        per: pick(form.offer?.per, 30, "Price suffix", errors),
        badge: pick(form.offer?.badge, 30, "Offer badge", errors),
        note: pick(form.offer?.note, 120, "Small print", errors),
        validity: pick(form.offer?.validity, 80, "Validity", errors),
      }),
    };
  }

  const themeValues = {
    primary: pick(form.theme?.primary, 7, "Main colour", errors),
    primaryDark: pick(form.theme?.primaryDark, 7, "Dark colour", errors),
    accent: pick(form.theme?.accent, 7, "Accent colour", errors),
    tint: pick(form.theme?.tint, 7, "Light tint", errors),
  };
  if (Object.values(themeValues).some((v) => v !== undefined && !HEX.test(v))) {
    errors.push("Colours must be hex values like #0242A2.");
  }

  let sections: AdSectionKey[] | undefined;
  if (form.sectionsMode === "custom") {
    sections = [...new Set((form.sections ?? []).filter((s) => AD_SECTION_KEYS.includes(s)))];
    if (!sections.length) errors.push("Turn on at least one section, or use the design's default sections.");
  }

  const overrides: AdPageOverrides = {};
  if (hero) overrides.hero = hero;
  if (offer !== undefined) overrides.offer = offer;
  const theme = compact(themeValues);
  if (theme) overrides.theme = theme;
  const formOverride = compact({
    title: pick(form.form?.title, 120, "Form title", errors),
    subtitle: pick(form.form?.subtitle, 200, "Form sub-title", errors),
    submitLabel: pick(form.form?.submitLabel, 40, "Form button text", errors),
  });
  if (formOverride) overrides.form = formOverride;
  const finalCta = compact({
    title: pick(form.finalCta?.title, 160, "Final section title", errors),
    subtitle: pick(form.finalCta?.subtitle, 300, "Final section text", errors),
    button: pick(form.finalCta?.button, 40, "Final section button", errors),
  });
  if (finalCta) overrides.finalCta = finalCta;
  const portfolioText = compact({
    title: pick(form.portfolio?.title, 120, "Our work title", errors),
    subtitle: pick(form.portfolio?.subtitle, 300, "Our work text", errors),
  });
  let workItems: AdPortfolioItem[] | undefined;
  if (form.workMode === "custom") {
    const items = form.workItems ?? [];
    if (!items.length) errors.push("Add at least one work sample, or use the service's samples.");
    if (items.length > AD_WORK_MAX_ITEMS) errors.push(`Use at most ${AD_WORK_MAX_ITEMS} work samples.`);
    workItems = items.map((item, i) => {
      const n = i + 1;
      const title = pick(item.title, 60, `Work sample ${n} title`, errors);
      if (!title) errors.push(`Work sample ${n} needs a title.`);
      const image = pick(item.image, 500, `Work sample ${n} image`, errors);
      if (image && !AD_IMAGE_URL_PATTERN.test(image)) {
        errors.push(`Work sample ${n}: upload the image here, or use a path starting with /.`);
      }
      const mockup: AdMockup = item.mockup === "chat" || item.mockup === "app" ? item.mockup : "website";
      return {
        title: title ?? "",
        tag: pick(item.tag, 30, `Work sample ${n} tag`, errors) ?? "",
        ...(image ? { image } : { mockup }),
      };
    });
  }
  const portfolio = compact({ ...portfolioText, items: workItems });
  if (portfolio) overrides.portfolio = portfolio;
  const seo = compact({
    title: pick(form.seo?.title, 120, "Browser tab title", errors),
    description: pick(form.seo?.description, 300, "Description", errors),
  });
  if (seo) overrides.seo = seo;
  if (sections) overrides.sections = sections;

  if (errors.length) return { ok: false, message: errors[0] };
  return {
    ok: true,
    value: {
      label: String(form.label ?? "").trim().slice(0, 120),
      slug,
      design,
      status,
      overrides,
    },
  };
}

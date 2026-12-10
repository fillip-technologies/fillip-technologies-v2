"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/server/auth/session";
import { UNAUTHORIZED, type SaveState } from "@/server/content/types";
import { AD_SLUG_MAX, AD_SLUG_PATTERN, adPagePath, getAdService } from "@/data/ad-landing/pages";
import { cleanAdPageForm, type AdPageForm } from "@/data/ad-landing/page-form";
import type { AdDesignKey } from "@/data/ad-landing/types";
import {
  AD_PHONE_PATTERN,
  AD_SETTING_PATTERNS,
  DEFAULT_AD_SETTINGS,
  digitsOnly,
  type AdSettings,
} from "@/data/ad-landing/settings";
import { saveAdSettingsRow } from "./settings";
import {
  deleteAdPageRow,
  findSlugOwner,
  getAdPageRecord,
  insertAdPage,
  invalidateAdPageCache,
  updateAdPage,
} from "./pages";

/**
 * Admin → Ad Pages. Every action checks the session, then refreshes the cached
 * copies of each URL it touched so the change shows on the live page at once.
 */

const ADMIN_LIST = "/admin/ad-pages";

async function refresh(service: string, slugs: string[], id?: string): Promise<void> {
  await invalidateAdPageCache(service, slugs);
  for (const slug of slugs) revalidatePath(adPagePath(service, slug));
  revalidatePath(ADMIN_LIST);
  if (id) revalidatePath(`${ADMIN_LIST}/${id}`);
}

/** Why `slug` can't be used for a page of `service`, or null when it can. */
async function slugProblem(service: string, slug: string, selfId?: string): Promise<string | null> {
  if (!AD_SLUG_PATTERN.test(slug) || slug.length > AD_SLUG_MAX) {
    return `URL name can use only small letters, numbers and dashes (e.g. "diwali-offer"), up to ${AD_SLUG_MAX} characters.`;
  }
  const owner = await findSlugOwner(service, slug);
  if (!owner || owner.id === selfId) return null;
  return owner.current
    ? `“${adPagePath(service, slug)}” is already used by “${owner.label}”. Choose another URL name.`
    : `“${adPagePath(service, slug)}” was the old URL of “${owner.label}” and still forwards there, so old ads keep working. Choose another URL name.`;
}

const isDuplicateKey = (err: unknown) =>
  Boolean(err && typeof err === "object" && "code" in err && (err as { code: unknown }).code === 11000);

/** Create a page with the service's default content. It is live at once. */
export async function createAdPage(input: {
  service: string;
  design: AdDesignKey;
  slug: string;
  label: string;
}): Promise<SaveState & { id?: string }> {
  if (!(await getSession())) return UNAUTHORIZED;

  const service = getAdService(String(input.service ?? ""));
  if (!service) return { ok: false, message: "Choose a service." };
  const design: AdDesignKey = input.design === "b" ? "b" : "a";
  const slug = String(input.slug ?? "").trim().toLowerCase();
  if (!slug) return { ok: false, message: "Enter a URL name, e.g. diwali-offer." };

  try {
    const problem = await slugProblem(service.key, slug);
    if (problem) return { ok: false, message: problem };

    const label = String(input.label ?? "").trim().slice(0, 120) || `${service.name} – ${slug}`;
    const id = await insertAdPage({ service: service.key, slug, design, status: "live", label, overrides: {} });
    await refresh(service.key, [slug]);
    return { ok: true, message: "Page created. It is live now.", id };
  } catch (err) {
    if (isDuplicateKey(err)) return { ok: false, message: "That URL is already used. Choose another URL name." };
    console.error("createAdPage failed:", err);
    return { ok: false, message: "Something went wrong while creating the page." };
  }
}

/** Save everything from the editor. A new URL name keeps the old URL working. */
export async function saveAdPage(id: string, form: AdPageForm): Promise<SaveState & { path?: string }> {
  if (!(await getSession())) return UNAUTHORIZED;
  const page = await getAdPageRecord(id);
  if (!page) return { ok: false, message: "This page no longer exists. Go back to the list." };

  const cleaned = cleanAdPageForm(form);
  if (!cleaned.ok) return cleaned;
  const next = cleaned.value;

  try {
    const renamed = next.slug !== page.variant;
    if (renamed) {
      const problem = await slugProblem(page.service, next.slug, page.id);
      if (problem) return { ok: false, message: problem };
    }
    const previousSlugs = renamed
      ? [...new Set([...page.previousSlugs.filter((s) => s !== next.slug), page.variant])]
      : page.previousSlugs;

    await updateAdPage(id, {
      slug: next.slug,
      design: next.design,
      status: next.status,
      label: next.label || page.label,
      overrides: next.overrides,
      previous_slugs: previousSlugs,
    });
    await refresh(page.service, [next.slug, ...previousSlugs], id);

    const path = adPagePath(page.service, next.slug);
    return {
      ok: true,
      path,
      message: renamed
        ? `Saved. New URL: ${path}. The old URL forwards to it, so running ads keep working.`
        : next.status === "live"
          ? "Saved. Changes are live on the page."
          : "Saved. The page is paused: visitors go to the service's main page.",
    };
  } catch (err) {
    if (isDuplicateKey(err)) return { ok: false, message: "That URL is already used. Choose another URL name." };
    console.error("saveAdPage failed:", err);
    return { ok: false, message: "Something went wrong while saving." };
  }
}

/** Live: the page shows. Paused: visitors go to the service's main page. */
export async function setAdPageStatus(id: string, status: "live" | "paused"): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const page = await getAdPageRecord(id);
  if (!page) return { ok: false, message: "This page no longer exists." };

  try {
    const next = status === "paused" ? "paused" : "live";
    await updateAdPage(id, { status: next });
    await refresh(page.service, [page.variant, ...page.previousSlugs], id);
    return {
      ok: true,
      message:
        next === "live"
          ? "Page is live."
          : "Page paused. Anyone opening it is sent to the service's main page.",
    };
  } catch (err) {
    console.error("setAdPageStatus failed:", err);
    return { ok: false, message: "Something went wrong." };
  }
}

/** Copy a page (content, design, colours) under a new URL. */
export async function duplicateAdPage(id: string): Promise<SaveState & { id?: string }> {
  if (!(await getSession())) return UNAUTHORIZED;
  const page = await getAdPageRecord(id);
  if (!page) return { ok: false, message: "This page no longer exists." };

  try {
    let slug = `${page.variant}-copy`.slice(0, AD_SLUG_MAX);
    for (let n = 2; (await findSlugOwner(page.service, slug)) && n < 50; n++) {
      slug = `${page.variant}-copy-${n}`.slice(0, AD_SLUG_MAX);
    }
    const newId = await insertAdPage({
      service: page.service,
      slug,
      design: page.design,
      status: "live",
      label: `${page.label || page.variant} (copy)`.slice(0, 120),
      overrides: page.overrides,
    });
    await refresh(page.service, [slug]);
    return { ok: true, message: `Copied to ${adPagePath(page.service, slug)}.`, id: newId };
  } catch (err) {
    console.error("duplicateAdPage failed:", err);
    return { ok: false, message: "Something went wrong while copying." };
  }
}

/** Delete a page for good. Its URLs (old ones too) stop working. */
export async function deleteAdPage(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const page = await getAdPageRecord(id);
  if (!page) return { ok: false, message: "This page no longer exists." };

  try {
    await deleteAdPageRow(id);
    await refresh(page.service, [page.variant, ...page.previousSlugs]);
    return { ok: true, message: "Page deleted." };
  } catch (err) {
    console.error("deleteAdPage failed:", err);
    return { ok: false, message: "Something went wrong while deleting." };
  }
}

/* ------------------------------------------------- tracking & contact -- */

const SETTING_LABELS: Record<keyof typeof AD_SETTING_PATTERNS, { name: string; example: string }> = {
  gtmId: { name: "GTM container ID", example: "GTM-ABC1234" },
  ga4Id: { name: "GA4 measurement ID", example: "G-ABC123XYZ" },
  googleAdsId: { name: "Google Ads ID", example: "AW-123456789" },
  googleAdsLeadLabel: { name: "Google Ads conversion label", example: "AbC-D_efG-h12" },
  metaPixelId: { name: "Meta Pixel ID", example: "1234567890123456" },
};

/** Save the tracking tags and phone numbers used by every ad page. */
export async function saveAdSettings(input: AdSettings): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;

  const clean = { ...DEFAULT_AD_SETTINGS };
  for (const key of Object.keys(AD_SETTING_PATTERNS) as (keyof typeof AD_SETTING_PATTERNS)[]) {
    let value = String(input[key] ?? "").trim();
    if (key !== "googleAdsLeadLabel") value = value.toUpperCase();
    if (value && !AD_SETTING_PATTERNS[key].test(value)) {
      const { name, example } = SETTING_LABELS[key];
      return { ok: false, message: `${name} doesn't look right. It should look like ${example}.` };
    }
    clean[key] = value;
  }
  if (clean.googleAdsLeadLabel && !clean.googleAdsId) {
    return { ok: false, message: "Add the Google Ads ID too: the conversion label alone does nothing." };
  }

  const phone = String(input.phone ?? "").trim();
  if (!AD_PHONE_PATTERN.test(digitsOnly(phone))) {
    return { ok: false, message: "Enter the phone number with country code, e.g. +91 72579 30444." };
  }
  const whatsapp = String(input.whatsapp ?? "").trim();
  if (whatsapp && !AD_PHONE_PATTERN.test(digitsOnly(whatsapp))) {
    return { ok: false, message: "Enter the WhatsApp number with country code, e.g. +91 72579 30444." };
  }
  clean.phone = phone.slice(0, 30);
  clean.whatsapp = (whatsapp || phone).slice(0, 30);

  try {
    await saveAdSettingsRow(clean);
    // Every /lp page shows the numbers and loads the tags.
    revalidatePath("/lp", "layout");
    revalidatePath(`${ADMIN_LIST}/settings`);
    return { ok: true, message: "Saved. All ad pages use these settings now." };
  } catch (err) {
    console.error("saveAdSettings failed:", err);
    return { ok: false, message: "Something went wrong while saving." };
  }
}

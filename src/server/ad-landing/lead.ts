import { z } from "zod";
import { adPagePath } from "@/data/ad-landing/pages";
import { adLeadSource, findAdPage } from "@/server/ad-landing/pages";
import type { LeadTracking } from "@/server/contact/queries";

/**
 * Lead submissions from the ad landing pages (/lp/...).
 *
 * Kept apart from the site-wide contactSchema because ad forms ask less:
 * name + phone are required; WhatsApp, email, company, city, need and message
 * are optional.
 */

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const PHONE_RE = /^\+?\d{10,15}$/;
const stripPhone = (v: string) => v.replace(/[\s()-]/g, "");

export const adLeadSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  phone: z
    .string()
    .trim()
    .transform(stripPhone)
    .pipe(z.string().regex(PHONE_RE, "Please enter a valid phone number")),
  whatsapp: z
    .string()
    .trim()
    .transform(stripPhone)
    .pipe(z.string().regex(PHONE_RE, "Please enter a valid WhatsApp number"))
    .optional()
    .or(z.literal("")),
  email: z.email("Enter a valid email").max(200).optional().or(z.literal("")),
  company: optionalText(120),
  city: optionalText(120),
  need: optionalText(120),
  message: optionalText(2000),
  /** Honeypot: hidden from people, filled in by bots. */
  website: optionalText(200),
  page: z.object({
    service: z.string().trim().max(60),
    variant: z.string().trim().max(60),
  }),
  attribution: z
    .object({
      utm_source: optionalText(200),
      utm_medium: optionalText(200),
      utm_campaign: optionalText(200),
      utm_term: optionalText(200),
      utm_content: optionalText(200),
      gclid: optionalText(500),
      gbraid: optionalText(500),
      wbraid: optionalText(500),
      fbclid: optionalText(500),
      landing_url: optionalText(1000),
      referrer: optionalText(1000),
    })
    .optional(),
});

export type AdLeadInput = z.infer<typeof adLeadSchema>;

const META_SOURCES = new Set(["facebook", "fb", "meta", "instagram", "ig"]);

/** Google Ads, Meta Ads, or whatever utm_source says. Click ids win over UTMs,
 * because ad platforms add them automatically while UTMs are typed by hand. */
export function detectPlatform(a: AdLeadInput["attribution"]): string {
  if (!a) return "Direct / Unknown";
  if (a.gclid || a.gbraid || a.wbraid) return "Google Ads";
  if (a.fbclid) return "Meta Ads";
  const source = (a.utm_source ?? "").toLowerCase();
  if (source === "google" || source === "adwords") return "Google Ads";
  if (META_SOURCES.has(source)) return "Meta Ads";
  return a.utm_source || "Direct / Unknown";
}

/** Turn a validated submission into the fields of a lead. */
export async function buildAdLead(input: AdLeadInput) {
  const match = await findAdPage(input.page.service, input.page.variant).catch(() => null);
  const page = match?.kind === "page" ? match.page : null;
  const serviceName = page?.content.name ?? input.page.service;
  const design = page?.entry.design ?? "?";
  const path = page?.path ?? adPagePath(input.page.service, input.page.variant);

  const message =
    [
      `Enquiry from ad landing page: ${serviceName} (Design ${design.toUpperCase()})`,
      input.need ? `Needs: ${input.need}` : null,
      input.message ? `\n${input.message}` : null,
    ]
      .filter(Boolean)
      .join("\n");

  const a = input.attribution ?? {};
  const tracking: LeadTracking = {
    platform: detectPlatform(input.attribution),
    page: path,
    service: serviceName,
    variant: input.page.variant,
    design,
  };
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "gclid",
    "gbraid",
    "wbraid",
    "fbclid",
    "landing_url",
    "referrer",
  ] as const) {
    if (a[key]) tracking[key] = a[key];
  }

  return {
    name: input.name,
    email: input.email || "",
    phone: input.phone,
    whatsapp: input.whatsapp || null,
    company: input.company || "",
    city: input.city || null,
    message,
    // No packageCategory: that would replace the "Ad Pages" filter tag in the
    // admin leads table. The service is in `tracking` instead.
    source: adLeadSource(input.page.service, input.page.variant),
    tracking,
  };
}

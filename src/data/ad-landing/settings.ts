/**
 * Settings shared by every ad landing page (/lp/...): tracking tags and the
 * phone / WhatsApp number. Edited in Admin → Ad Pages → Tracking & contact
 * (stored in site_content under AD_SETTINGS_KEY).
 *
 * Until someone saves that screen, the defaults below apply. The Google Ads
 * and Meta defaults come from environment variables:
 *
 *   NEXT_PUBLIC_GOOGLE_ADS_ID          e.g. AW-123456789
 *   NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL  conversion label of the "Lead" action
 *   NEXT_PUBLIC_META_PIXEL_ID          e.g. 1234567890123456
 *
 * An empty id means that tag is not loaded.
 */

export const AD_SETTINGS_KEY = "ad-pages:settings";

export type AdSettings = {
  /** Google Tag Manager container, e.g. GTM-ABC1234. */
  gtmId: string;
  /** GA4 measurement id, e.g. G-PLLBQ2B299. */
  ga4Id: string;
  /** Google Ads account tag, e.g. AW-123456789. */
  googleAdsId: string;
  /** Conversion label of the Google Ads "Lead" action. */
  googleAdsLeadLabel: string;
  metaPixelId: string;
  /** Phone number as shown and dialled, e.g. "+91 72579 30444". */
  phone: string;
  /** WhatsApp number with country code, e.g. "+91 72579 30444". */
  whatsapp: string;
};

export const DEFAULT_AD_SETTINGS: AdSettings = {
  gtmId: "",
  // The site's existing GA4 property.
  ga4Id: "G-PLLBQ2B299",
  googleAdsId: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "",
  googleAdsLeadLabel: process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL ?? "",
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "",
  // The site's main number.
  phone: "+91 72579 30444",
  whatsapp: "+91 72579 30444",
};

/** What each id must look like. They end up inside inline scripts, so nothing
 * else may get through. */
export const AD_SETTING_PATTERNS = {
  gtmId: /^GTM-[A-Z0-9]{4,12}$/,
  ga4Id: /^G-[A-Z0-9]{4,15}$/,
  googleAdsId: /^AW-\d{6,15}$/,
  googleAdsLeadLabel: /^[A-Za-z0-9_-]{4,40}$/,
  metaPixelId: /^\d{6,20}$/,
} as const;

/** Phone numbers in international form: + and country code, 10 to 15 digits.
 * WhatsApp links need the country code, and calls work with it from anywhere. */
export const AD_PHONE_PATTERN = /^\+\d{10,15}$/;

export const digitsOnly = (phone: string) => phone.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");

/** Links and text for the call and WhatsApp buttons. */
export type AdContact = {
  phoneDisplay: string;
  phoneTel: string;
  whatsappUrl: string;
};

export function adContact(settings: Pick<AdSettings, "phone" | "whatsapp">): AdContact {
  const phone = digitsOnly(settings.phone);
  return {
    phoneDisplay: settings.phone.trim(),
    phoneTel: `tel:${phone}`,
    whatsappUrl: `https://wa.me/${digitsOnly(settings.whatsapp || settings.phone).replace("+", "")}`,
  };
}

/** Tracking ids the browser needs. Only ids that pass their pattern. */
export type AdTrackingIds = Pick<
  AdSettings,
  "gtmId" | "ga4Id" | "googleAdsId" | "googleAdsLeadLabel" | "metaPixelId"
>;

export function safeTrackingIds(s: AdTrackingIds): AdTrackingIds {
  const ok = (key: keyof AdTrackingIds) => (AD_SETTING_PATTERNS[key].test(s[key]) ? s[key] : "");
  return {
    gtmId: ok("gtmId"),
    ga4Id: ok("ga4Id"),
    googleAdsId: ok("googleAdsId"),
    googleAdsLeadLabel: ok("googleAdsLeadLabel"),
    metaPixelId: ok("metaPixelId"),
  };
}

/** dataLayer event pushed on the thank-you page after a lead, for GTM
 * triggers: Custom Event, event name "ad_page_lead". */
export const AD_LEAD_EVENT = "ad_page_lead";

/** sessionStorage key set just before the thank-you redirect. The thank-you
 * page fires conversions only when it finds it, so a refresh or a direct visit
 * to /lp/thank-you never counts as a lead. */
export const LEAD_PENDING_KEY = "lp_lead_pending";

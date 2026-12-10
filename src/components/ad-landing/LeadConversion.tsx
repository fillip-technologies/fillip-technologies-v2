"use client";

import { useEffect } from "react";
import { AD_LEAD_EVENT, LEAD_PENDING_KEY } from "@/data/ad-landing/settings";

type TrackingWindow = Window & {
  dataLayer?: Record<string, unknown>[];
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

/** What the form stored before redirecting here. Older builds stored only
 * the service key. */
function readPending(raw: string): { service: string; page: string } {
  try {
    const parsed = JSON.parse(raw) as { service?: unknown; page?: unknown };
    return { service: String(parsed.service ?? ""), page: String(parsed.page ?? "") };
  } catch {
    return { service: raw, page: "" };
  }
}

/**
 * Reports the lead on the thank-you page:
 *   - a dataLayer event "ad_page_lead", for GTM triggers;
 *   - GA4 generate_lead and the Google Ads conversion, when those tags are set
 *     directly in the admin (not through GTM);
 *   - the Meta "Lead" event, when the pixel is loaded.
 *
 * Runs only when the form has just set LEAD_PENDING_KEY, and clears it, so a
 * refresh or a direct visit to the thank-you URL never counts as a lead.
 * No name or phone number is sent to any of them.
 */
export default function LeadConversion({
  googleAdsId,
  googleAdsLeadLabel,
}: {
  googleAdsId: string;
  googleAdsLeadLabel: string;
}) {
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(LEAD_PENDING_KEY);
      sessionStorage.removeItem(LEAD_PENDING_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    const { service, page } = readPending(raw);

    const w = window as TrackingWindow;
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: AD_LEAD_EVENT, ad_service: service, ad_page: page });

    if (typeof w.gtag === "function") {
      w.gtag("event", "generate_lead", { lead_source: "ad_landing_page", service });
      if (googleAdsId && googleAdsLeadLabel) {
        w.gtag("event", "conversion", { send_to: `${googleAdsId}/${googleAdsLeadLabel}` });
      }
    }
    if (typeof w.fbq === "function") {
      w.fbq("track", "Lead", { content_name: service });
    }
  }, [googleAdsId, googleAdsLeadLabel]);

  return null;
}

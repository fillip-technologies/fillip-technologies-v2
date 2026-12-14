import "server-only";
import { getContentData } from "@/server/content/queries";
import { getSection, sectionDefaults } from "@/server/content/home-sections";
import { getGlobalTestimonials } from "@/server/content/global-testimonials";
import type { AdLogo, AdSharedData } from "@/components/ad-landing/types";
import { adContact } from "@/data/ad-landing/settings";
import { getAdSettings } from "./settings";

const MAX_LOGOS = 14;

type ClientLogo = { image?: string; alt?: string; categories?: string };

/**
 * Client logos and testimonials for the ad pages. Both come from content the
 * admins already manage for the main site (home "Our Clients" and the global
 * testimonials), so ad pages never show anything the site doesn't.
 */
export async function getAdSharedData(): Promise<AdSharedData> {
  const [clients, testimonials, settings] = await Promise.all([
    getContentData("home.clients", sectionDefaults(getSection("clients")!)),
    getGlobalTestimonials(),
    getAdSettings(),
  ]);

  const all = ((clients.logos as ClientLogo[] | undefined) ?? []).filter(
    (l): l is ClientLogo & { image: string } => Boolean(l.image)
  );
  // Logos the admins tagged "priority" first, then the rest.
  const isPriority = (l: ClientLogo) => (l.categories ?? "").split(",").map((c) => c.trim()).includes("priority");
  const ordered = [...all.filter(isPriority), ...all.filter((l) => !isPriority(l))];
  const logos: AdLogo[] = ordered.slice(0, MAX_LOGOS).map((l) => ({ image: l.image, alt: l.alt ?? "Client logo" }));

  return { logos, testimonials, contact: adContact(settings) };
}

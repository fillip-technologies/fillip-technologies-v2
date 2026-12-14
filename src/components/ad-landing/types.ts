import type { AdContact } from "@/data/ad-landing/settings";
import type { GlobalTestimonial } from "@/data/testimonials";

/** A client logo, from the home page's CMS-managed "Our Clients" list. */
export type AdLogo = { image: string; alt: string };

/** Site-wide testimonials, managed in the admin under Testimonials. */
export type AdTestimonial = GlobalTestimonial;

/** Data loaded once per request and shared by every section of the page. */
export type AdSharedData = {
  logos: AdLogo[];
  testimonials: AdTestimonial[];
  /** Call and WhatsApp links, from Admin → Ad Pages → Tracking & contact. */
  contact: AdContact;
};

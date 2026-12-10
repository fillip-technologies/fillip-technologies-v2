import Link from "next/link";
import { adSettingsSaved, getAdSettings } from "@/server/ad-landing/settings";
import AdSettingsForm from "./AdSettingsForm";

export const metadata = { title: "Ad pages – Tracking & contact" };
export const dynamic = "force-dynamic";

export default async function AdSettingsPage() {
  const [settings, saved] = await Promise.all([getAdSettings(), adSettingsSaved()]);

  return (
    <section className="max-w-3xl">
      <nav className="mb-2 text-sm text-muted-foreground">
        <Link href="/admin/ad-pages" className="hover:text-heading">
          Ad pages
        </Link>{" "}
        / Tracking &amp; contact
      </nav>
      <h1 className="mb-1 text-lg font-semibold text-heading">Tracking &amp; contact</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Used by every ad page (/lp/…) and their thank-you page. The main website is not affected.
        Changes apply as soon as you save, no developer or deploy needed.
      </p>
      <AdSettingsForm initial={settings} saved={saved} />
    </section>
  );
}

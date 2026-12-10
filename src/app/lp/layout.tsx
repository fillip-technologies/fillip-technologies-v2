import type { Metadata } from "next";
import Script from "next/script";
import { safeTrackingIds } from "@/data/ad-landing/settings";
import { getAdSettings } from "@/server/ad-landing/settings";

/**
 * Layout for the paid-ads landing pages. Lives outside the (site) group, so
 * none of the site chrome (navbar, footer, chatbot, popup) loads here.
 *
 * Every /lp page is noindex: these pages exist for ads, and indexing them
 * would compete with the real service pages in search.
 *
 * Tracking tags come from Admin → Ad Pages → Tracking & contact. Each id is
 * checked against its format before it goes into a script.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdLandingLayout({ children }: { children: React.ReactNode }) {
  const { gtmId, ga4Id, googleAdsId, metaPixelId } = safeTrackingIds(await getAdSettings());
  const gtagId = ga4Id || googleAdsId;

  return (
    <>
      {gtmId && (
        <>
          <Script id="lp-gtm" strategy="afterInteractive">
            {`
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${gtmId}');
            `}
          </Script>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        </>
      )}
      {gtagId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gtagId}`} strategy="afterInteractive" />
          <Script id="lp-gtag" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              ${ga4Id ? `gtag('config', '${ga4Id}');` : ""}
              ${googleAdsId ? `gtag('config', '${googleAdsId}');` : ""}
            `}
          </Script>
        </>
      )}
      {metaPixelId && (
        <Script id="lp-meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
            n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
            document,'script','https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
      {children}
    </>
  );
}

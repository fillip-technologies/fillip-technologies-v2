import "./globals.css";

import { Geist } from "next/font/google";
import type { Metadata } from "next";
import { baseMetadata } from "@/lib/seo/metadata";
import WhatsAppButton from "@/components/Home/WhatsAppButton";

const geist = Geist({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  ...baseMetadata(),
  // Google Search Console ownership: <meta name="google-site-verification" ...>
  // Bing Webmaster Tools ownership:   <meta name="msvalidate.01" ...>
  verification: {
    google: "-ob6_m-5aqC2zUMEYbPiJDBJQfkOTnOZcyIj8D9qGEE",
    other: {
      "msvalidate.01": "46598F2EB2A5227247E51690A926F243",
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Establish the connection to our image CDN early so the first
            next/image request (e.g. the hero) doesn't pay DNS+TLS on the
            critical path. Lighthouse flagged "no origins were preconnected". */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className={geist.className}>
        {children}
        {/* Floating WhatsApp button on every public page (hidden in /admin). */}
        <WhatsAppButton />
      </body>
    </html>
  );
}

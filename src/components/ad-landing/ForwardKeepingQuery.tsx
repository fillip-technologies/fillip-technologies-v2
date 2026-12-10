"use client";

import { useEffect } from "react";

/**
 * Sends the visitor on to `to`, keeping the query string and hash.
 *
 * Used when an ad page was renamed. A server redirect can't do this here: the
 * page is cached without its query string, and the ad's click id (gclid,
 * fbclid) and UTM values must reach the new page for the conversion to count.
 */
export default function ForwardKeepingQuery({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(`${to}${window.location.search}${window.location.hash}`);
  }, [to]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6 text-center text-slate-600">
      <p>
        Taking you to the page…{" "}
        <a href={to} className="font-semibold text-slate-900 underline">
          Continue
        </a>
      </p>
    </main>
  );
}

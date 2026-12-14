import Link from "next/link";

/**
 * Minimal footer. Only legal links: ad platforms expect a privacy policy to be
 * reachable, and nothing else should lead visitors off the page.
 */
export default function AdFooter() {
  return (
    <footer className="relative border-t border-white/10 bg-[#070B1A] px-5 py-7 text-white sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <p className="text-sm text-white/60">© {new Date().getFullYear()} Fillip Technologies Pvt Ltd. All rights reserved.</p>
        <nav aria-label="Legal" className="flex gap-5">
          <Link href="/privacy-policy" className="text-sm text-white/60 transition hover:text-white">
            Privacy Policy
          </Link>
          <Link href="/terms" className="text-sm text-white/60 transition hover:text-white">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}

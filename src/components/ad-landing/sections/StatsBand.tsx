import type { AdServiceContent } from "@/data/ad-landing/types";
import { Container } from "./parts";

/** A band of headline numbers on the theme gradient, with the home page's grid. */
export default function StatsBand({ stats }: { stats: AdServiceContent["stats"] }) {
  return (
    <section
      aria-label="Fillip in numbers"
      className="relative overflow-hidden bg-gradient-to-r from-lp-primary-dark via-lp-primary to-lp-primary-dark py-14 text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/3 size-72 rounded-full bg-lp-accent/30 blur-[100px]" />
      <Container className="relative">
        <ul className="grid grid-cols-2 gap-8 text-center lg:grid-cols-4 lg:divide-x lg:divide-white/15">
          {stats.map((s) => (
            <li key={s.label}>
              <span className="block text-4xl font-bold tracking-[-0.03em] sm:text-5xl">{s.value}</span>
              <span className="mt-2 block text-sm font-medium text-white/75">{s.label}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

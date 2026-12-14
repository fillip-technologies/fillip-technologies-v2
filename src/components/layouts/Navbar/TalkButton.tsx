import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

function TalkButton({ label = "Get Proposal", href = "/contact", comingSoon = false }: { label?: string; href?: string; comingSoon?: boolean }) {
  const className = "group inline-flex h-11 min-w-[132px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-card px-4 text-xs font-semibold text-heading transition-all duration-300 hover:bg-primary hover:text-primary-foreground 2xl:min-w-[154px] 2xl:gap-2 2xl:px-5 2xl:text-sm";

  const content = (
    <>
      <span>{label}</span>
      {comingSoon && (
        <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-[8px] font-bold uppercase leading-none tracking-wider text-primary-foreground shadow-sm">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          Coming soon
        </span>
      )}
      {!comingSoon && (
        <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      )}
    </>
  );

  return (
    <div className="relative inline-flex">
      {!comingSoon && (
        <>
          <div className="pointer-events-none absolute -top-3 right-0 text-[12px] text-primary ai-star">✦</div>
          <div className="pointer-events-none absolute -top-1 right-5 text-[8px] text-accent ai-star-delayed">✧</div>
        </>
      )}
      <div className="animated-border inline-flex rounded-full p-[1px]">
        {comingSoon ? (
          <button type="button" className={className}>{content}</button>
        ) : (
          <Link href={href} className={className}>{content}</Link>
        )}
      </div>
    </div>
  );
}

export default TalkButton;
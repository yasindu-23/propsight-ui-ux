import { container } from "@/lib/ui";
import { Illustration, type IllustrationName } from "./illustration";

export function PageIntro({
  kicker,
  title,
  children,
  compact = false,
  illustration,
}: {
  kicker?: string;
  title: string;
  children?: React.ReactNode;
  /** Less vertical space (e.g. above the feature tabs). */
  compact?: boolean;
  /** Optional vector illustration shown beside the title (under it on phones). */
  illustration?: IllustrationName;
}) {
  return (
    <section className="border-b border-line">
      <div
        className={`${container} ${compact ? "py-10 sm:py-14" : "py-12 sm:py-20"} ${
          illustration ? "grid items-center gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14" : ""
        }`}
      >
        <div>
          {kicker ? <p className="text-[15px] font-semibold text-gold-text">{kicker}</p> : null}
          <h1 className="mt-3 max-w-3xl text-[clamp(2.1rem,5vw,3.75rem)] font-bold leading-[1.05]">{title}</h1>
          {children ? <div className="mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">{children}</div> : null}
        </div>
        {illustration ? (
          <div className="mx-auto w-full max-w-[300px] sm:max-w-[380px] lg:max-w-[440px]">
            <Illustration name={illustration} preload sizes="(min-width: 1024px) 440px, 300px" />
          </div>
        ) : null}
      </div>
    </section>
  );
}

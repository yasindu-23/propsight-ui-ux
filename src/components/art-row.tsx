import { cn } from "@/lib/ui";
import { Illustration, type IllustrationName } from "./illustration";

/**
 * One row: a picture on a sand panel beside a short block of text.
 * Rows alternate sides on desktop; on phones the picture always comes first.
 * Used by Features and How it works, so both pages read the same way.
 */
export function ArtRow({
  art,
  flip = false,
  children,
  className,
  id,
}: {
  art: IllustrationName;
  flip?: boolean;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div id={id} className={cn("grid items-center gap-6 md:grid-cols-2 md:gap-12 lg:gap-16", className)}>
      <div className={cn("flex aspect-[16/10] items-center justify-center rounded-[1.25rem] bg-sand px-8 py-6 sm:px-12 sm:py-8", flip && "md:order-2")}>
        <Illustration name={art} sizes="(min-width: 768px) 420px, 80vw" className="max-h-full w-auto" />
      </div>
      <div className="max-w-xl">{children}</div>
    </div>
  );
}

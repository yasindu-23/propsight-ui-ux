import Image from "next/image";
import { cn } from "@/lib/ui";

/**
 * Vector illustrations from unDraw (undraw.co, free licence, no attribution needed),
 * recoloured to the brand: accent #EE9F3A (gold), dark #1B1F26 / #2B3139 (ink).
 * Files live in /public/illustrations.
 */
const art = {
  "hero-property": { w: 960, h: 689, alt: "A house with its documents kept safe beside it" },
  "step-add-property": { w: 997, h: 465, alt: "" },
  "step-connect": { w: 462, h: 689, alt: "" },
  "step-work": { w: 960, h: 572, alt: "" },
  "step-decide": { w: 799, h: 618, alt: "" },
  "feature-financials": { w: 960, h: 743, alt: "" },
  "feature-documents": { w: 952, h: 586, alt: "" },
  "feature-maintenance": { w: 819, h: 697, alt: "" },
  "feature-ai": { w: 960, h: 556, alt: "" },
  "feature-invest": { w: 909, h: 453, alt: "" },
  "feature-dashboard": { w: 960, h: 743, alt: "" },
  "feature-tasks": { w: 960, h: 743, alt: "" },
  "feature-collaboration": { w: 936, h: 505, alt: "" },
  why: { w: 1009, h: 880, alt: "" },
  security: { w: 915, h: 798, alt: "" },
  demo: { w: 800, h: 660, alt: "" },
  accountant: { w: 712, h: 800, alt: "" },
  // The three main features (composed from unDraw art + Lucide icons, see new-demo-flow/scripts/build-feature-illustrations.js).
  "why-handled": { w: 960, h: 530, alt: "An owner relaxing at home while value news, tax and maintenance are all ticked off" },
  "value-news": { w: 960, h: 530, alt: "A house with a rising value chart arriving as a notification" },
  "tax-reports": { w: 960, h: 530, alt: "Papers filed into one folder next to a finished tax report" },
  "maintenance-reminder": { w: 960, h: 530, alt: "A calendar reminder bell with a home repair task" },
} as const;

export type IllustrationName = keyof typeof art;

export function Illustration({
  name,
  className,
  preload = false,
  sizes = "(min-width: 1024px) 480px, 90vw",
}: {
  name: IllustrationName;
  className?: string;
  preload?: boolean;
  sizes?: string;
}) {
  const a = art[name];
  return (
    <Image
      src={`/illustrations/${name}.svg`}
      width={a.w}
      height={a.h}
      alt={a.alt}
      aria-hidden={a.alt ? undefined : true}
      unoptimized
      preload={preload}
      sizes={sizes}
      className={cn("h-auto w-full select-none", className)}
    />
  );
}

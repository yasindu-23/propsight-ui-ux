import type { Metadata } from "next";
import { Suspense } from "react";
import { steps } from "@/content/site";
import { container } from "@/lib/ui";
import { Delayed } from "@/lib/demo";
import { PageIntro } from "@/components/page-intro";
import { CtaBand } from "@/components/cta-band";
import { ArtRow } from "@/components/art-row";
import { StepsSkeleton } from "@/components/skeleton";
import type { IllustrationName } from "@/components/illustration";

export const metadata: Metadata = { title: "How it works" };

/** Four plain steps, one picture each. Same titles and pictures as the home page teaser. */
function HowItWorksContent() {
  return (
    <>
      <section>
        <ol className={`${container} space-y-16 py-12 sm:space-y-24 sm:py-20`}>
          {steps.map((s, i) => (
            <li key={s.title}>
              <ArtRow art={s.art as IllustrationName} flip={i % 2 === 1}>
                <p className="flex size-10 items-center justify-center rounded-full bg-ink font-display text-lg font-bold tabular-nums text-white">
                  <span className="sr-only">Step </span>
                  {i + 1}
                </p>
                <h2 className="mt-5 text-2xl font-bold sm:text-[1.75rem]">{s.title}</h2>
                <p className="mt-3 text-lg leading-relaxed text-muted">{s.text}</p>
                {"note" in s ? <p className="mt-4 border-l-2 border-gold pl-4 text-[15px] text-muted">{s.note}</p> : null}
              </ArtRow>
            </li>
          ))}
        </ol>
      </section>
      <CtaBand title="Add your first property in a few minutes." />
    </>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <PageIntro kicker="How it works" title="Four steps from your first property to better decisions.">
        Set it up once. After that, Propsights keeps your records and reminds you when something needs you.
      </PageIntro>
      <Suspense fallback={<StepsSkeleton />}>
      <Delayed>
        <HowItWorksContent />
      </Delayed>
    </Suspense>
    </>
  );
}

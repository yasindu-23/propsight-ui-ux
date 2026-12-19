import type { Metadata } from "next";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { featureArt, pillars } from "@/content/site";
import { container } from "@/lib/ui";
import { Delayed } from "@/lib/demo";
import { PageIntro } from "@/components/page-intro";
import { ArtRow } from "@/components/art-row";
import { CtaBand } from "@/components/cta-band";
import { FeaturesSkeleton } from "@/components/skeleton";
import type { IllustrationName } from "@/components/illustration";

export const metadata: Metadata = { title: "Features" };

/** Every feature on one page, grouped by Record, Research and Remind. */
function FeatureList() {
  let row = 0;
  return (
    <>
      <div className={`${container} pb-12 sm:pb-20`}>
        {pillars.map((p) => (
          <section
            key={p.id}
            id={p.id}
            aria-labelledby={`${p.id}-title`}
            className="scroll-mt-20 pt-12 sm:pt-20 lg:scroll-mt-24"
          >
            <div className="border-b border-line pb-6 sm:pb-8">
              <h2
                id={`${p.id}-title`}
                className="text-3xl font-bold sm:text-4xl"
              >
                {p.title}.
              </h2>
              <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">
                {p.solution}
              </p>
            </div>

            <ul className="mt-10 space-y-14 sm:mt-14 sm:space-y-20">
              {p.features.map((f) => {
                const flip = row++ % 2 === 1;
                return (
                  <li key={f.slug}>
                    <ArtRow
                      id={f.slug}
                      art={featureArt[f.slug] as IllustrationName}
                      flip={flip}
                      className="scroll-mt-24"
                    >
                      <h3 className="text-2xl font-bold sm:text-[1.75rem]">
                        {f.name}
                      </h3>
                      {f.plan ? (
                        <p className="mt-2 inline-block rounded-full bg-peach px-2.5 py-0.5 text-xs font-semibold text-ink">
                          {f.plan}
                        </p>
                      ) : null}
                      <p className="mt-3 text-lg leading-relaxed text-muted">
                        {f.tagline}
                      </p>
                      <ul className="mt-5 space-y-3">
                        {f.benefits.map((b) => (
                          <li
                            key={b}
                            className="flex items-center gap-3 text-[17px] font-medium"
                          >
                            <Check
                              aria-hidden="true"
                              className="size-5 shrink-0 text-success"
                            />
                            {b}
                          </li>
                        ))}
                      </ul>
                    </ArtRow>
                  </li>
                );
              })}
            </ul>

            {p.note ? (
              <p className="mt-10 text-sm text-muted">{p.note}</p>
            ) : null}
          </section>
        ))}
      </div>
    </>
  );
}

export default function FeaturesPage() {
  return (
    <>
      <PageIntro
        kicker="Features"
        title="Everything your assistant does for you."
        compact
      >
        Eight features in three groups. Scroll down to see them all.
      </PageIntro>
      <Suspense fallback={<FeaturesSkeleton />}>
        <Delayed ms={450}>
          <FeatureList />
        </Delayed>
      </Suspense>
      <CtaBand title="Try Record, Research and Remind on your own property." />
    </>
  );
}

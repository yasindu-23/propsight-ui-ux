import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { audiences, mainFeatures, stakes, worksWith } from "@/content/site";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { container, h2, link } from "@/lib/ui";
import { Delayed } from "@/lib/demo";
import { PageIntro } from "@/components/page-intro";
import { CtaBand } from "@/components/cta-band";
import { WhySkeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Why Propsights" };

/** This page owns: the problem, what it costs, and who it's for. Solutions live on Features; data promises on Security. */
function WhyContent() {
  return (
    <>

      {/* The problem */}
      <section>
        <div className={`${container} py-12 sm:py-20`}>
          <h2 className={h2}>Three things busy owners never have time for</h2>
          {/* Pain first (in the owner's words), then our answer: the same tagline and picture as the homepage. */}
          <ul className="mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
            {mainFeatures.items.map((f) => (
              <li key={f.id} className="flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-white">
                <div className="flex items-center justify-center bg-sand p-6">
                  <Illustration name={f.art as IllustrationName} sizes="(min-width: 768px) 360px, 90vw" className="h-40 w-auto sm:h-44" />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-sm font-semibold text-gold-text">{f.eyebrow}</p>
                  <p className="mt-2 text-[17px] text-muted">{f.problem}</p>
                  <h3 className="mt-3 text-2xl leading-tight text-ink">{f.headline}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-body">{f.line}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* What it costs */}
      <section className="bg-sand">
        <div className={`${container} py-12 sm:py-20`}>
          <h2 className={`${h2} max-w-2xl`}>{stakes.title}</h2>
          <p className="mt-3 max-w-2xl text-lg text-muted">{stakes.intro}</p>
          <dl className="mt-10 grid gap-8 md:grid-cols-3">
            {stakes.items.map((s) => (
              <div key={s.name} className="border-t-2 border-ink pt-5">
                <dt className="font-display text-2xl font-bold">{s.name}</dt>
                <dd className="mt-2 text-[17px] leading-relaxed text-muted">{s.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Who it's for */}
      <section id="who-its-for">
        <div className={`${container} py-12 sm:py-20`}>
          <h2 className={h2}>Who it&rsquo;s for</h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {audiences.map((a) => (
              <li key={a.name} className="border-t-2 border-ink pt-5">
                <h3 className="text-xl font-bold">{a.name}</h3>
                <p className="mt-2 text-muted">{a.problem}</p>
                <p className="mt-3 font-semibold">{a.answer}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-2xl text-lg text-muted">
            Works alongside your {worksWith.slice(0, -1).join(", ").toLowerCase()} and {worksWith.at(-1)!.toLowerCase()}. Inviting
            them is optional, and you control what each person can see.
          </p>
        </div>
      </section>

      {/* Trust: one line here, the detail lives on /security */}
      <section className="border-t border-line">
        <div className={`${container} flex flex-col gap-3 py-8 sm:flex-row sm:items-center sm:justify-between`}>
          <p className="flex items-center gap-3 font-semibold">
            <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
            Your data is never sold or used to train AI.
          </p>
          <Link href="/security" className={`${link} inline-flex h-11 items-center`}>
            Read about security & privacy
          </Link>
        </div>
      </section>
      <CtaBand title="Stop losing money to missed claims and dates." />
    </>
  );
}

export default function WhyPage() {
  return (
    <>
      <PageIntro
        illustration={mainFeatures.why.art}
        kicker={mainFeatures.why.kicker}
        title={`${mainFeatures.why.title} ${mainFeatures.why.accent}`}
      >
        {mainFeatures.why.line}
      </PageIntro>
      <Suspense fallback={<WhySkeleton />}>
      <Delayed ms={450}>
        <WhyContent />
      </Delayed>
    </Suspense>
    </>
  );
}

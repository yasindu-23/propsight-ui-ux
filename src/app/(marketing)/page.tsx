import Link from "next/link";
import { Check } from "lucide-react";
import { audiences, hero, mainFeatures, pillars, plans, stakes, steps, yearly } from "@/content/site";
import { btnGold, btnOutline, container, h2, link } from "@/lib/ui";
import { IntegrationsMarquee } from "@/components/integrations-marquee";
import { Illustration, type IllustrationName } from "@/components/illustration";

const fromMonthly = Math.round(yearly(plans[0].quarterly) / 12);

// Same promises as the three main features below (one message, repeated, is remembered).
const heroCaption: Record<string, string> = {
  record: "All your tax reports, in one place",
  research: "What moves your value, brought to you",
  remind: "Maintenance you won't forget",
};

export default function HomePage() {
  return (
    <>
      {/* Hero: text + one vector illustration (house + its records). No product UI mockup. */}
      <section className="relative overflow-hidden">
        <div className={`${container} grid items-center gap-10 pb-12 pt-8 sm:gap-12 sm:pb-16 sm:pt-14 lg:grid-cols-[1fr_1.1fr] lg:pb-20 lg:pt-14`}>
          <div>
            <h1 className="max-w-[16ch] text-[clamp(2.1rem,4.6vw,3.7rem)] font-bold leading-[1.05] text-ink">
              {hero.headline}
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted sm:mt-6 sm:text-xl">{hero.sub}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 sm:mt-9">
              <Link href="/signup" className={btnGold("lg")}>
                {hero.primaryCta}
              </Link>
              <Link href="/demo" className={`${link} inline-flex h-11 items-center text-base`}>
                {hero.secondaryCta}
              </Link>
            </div>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <Check aria-hidden="true" className="size-4 text-success" />
              {hero.trialNote}
            </p>
          </div>

          {/* Illustration: your property and its paperwork, looked after. On phones the card sits under it. */}
          <figure>
            <div className="flex aspect-[16/11] items-center justify-center rounded-[1.5rem] bg-sand px-6 pb-12 pt-6 sm:aspect-[4/3] sm:px-10 sm:pb-24 sm:pt-8">
              <Illustration name="hero-property" preload sizes="(min-width: 1024px) 520px, 85vw" className="max-h-full w-auto" />
            </div>
            <div
             
              className="relative mx-3 -mt-10 rounded-2xl bg-white/95 p-5 shadow-[0_18px_40px_-20px_rgba(27,31,38,0.45)] backdrop-blur sm:mx-6 sm:-mt-28 sm:p-6"
            >
              <p className="text-sm font-medium text-muted">Propsights looks after your property for you</p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                {pillars.map((p) => (
                  <li key={p.id} className="verb">
                    <Link
                      href={`/features#${p.id}`}
                      className="group flex items-baseline gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 sm:block"
                    >
                      <span className="block shrink-0 font-display text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] text-ink group-hover:text-ink-soft sm:text-[clamp(1.35rem,2.4vw,1.9rem)]">
                        {p.verb}
                        <span className="text-gold">.</span>
                      </span>
                      <span className="block text-sm leading-snug text-muted sm:mt-1.5">{heroCaption[p.id]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        </div>
      </section>

      <IntegrationsMarquee />

      {/* The three main features. Glance rule: eyebrow = feature, headline = the benefit, one line, one big picture.
          Area intelligence leads and takes the full width: it is the most valuable job. */}
      <section aria-labelledby="main-features">
        <div className={`${container} py-14 sm:py-20 lg:py-24`}>
          <h2 id="main-features" className={`${h2} max-w-[22ch]`}>
            {mainFeatures.title}
          </h2>
          <div className="mt-10 grid gap-5 sm:mt-12 lg:grid-cols-2 lg:gap-6">
            {mainFeatures.items.map((f, k) => {
              const lead = k === 0;
              return (
                <article
                  key={f.id}
                  className={`grid overflow-hidden rounded-[1.5rem] border border-line bg-white ${lead ? "lg:col-span-2 lg:grid-cols-[1fr_1.15fr]" : ""}`}
                >
                  <div className={`flex items-center justify-center bg-sand p-8 sm:p-10 ${lead ? "lg:order-2 lg:p-14" : ""}`}>
                    <Illustration
                      name={f.art as IllustrationName}
                      sizes={lead ? "(min-width: 1024px) 560px, 90vw" : "(min-width: 1024px) 520px, 90vw"}
                      className={`w-auto ${lead ? "h-48 sm:h-60 lg:h-72" : "h-44 sm:h-52"}`}
                    />
                  </div>
                  <div className={`flex flex-col justify-center p-6 sm:p-8 ${lead ? "lg:p-14" : ""}`}>
                    <p className="flex items-center gap-3 text-sm font-semibold text-gold-text sm:text-base">
                      <span aria-hidden="true" className="h-1 w-8 rounded-full bg-gold" />
                      {f.eyebrow}
                    </p>
                    <h3 className={`mt-3 leading-[1.08] text-ink ${lead ? "text-[clamp(2rem,3.4vw,2.9rem)]" : "text-[clamp(1.75rem,3vw,2.4rem)]"}`}>
                      {f.headline}
                    </h3>
                    <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-body sm:text-lg">{f.line}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works: 3 steps (true sequence). Full detail lives on /how-it-works. */}
      <section>
        <div className={`${container} py-14 sm:py-20 lg:py-24`}>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className={h2}>Up and running in three steps.</h2>
            <Link href="/how-it-works" className={`${link} inline-flex h-11 items-center`}>
              See the full process
            </Link>
          </div>
          <ol className="mt-10 grid gap-5 sm:mt-14 md:grid-cols-3 md:gap-8">
            {steps.slice(0, 3).map((s, i) => (
              <li key={s.title} className="rounded-[var(--radius)] border border-line p-6 sm:p-7">
                <div className="mb-6 flex h-36 items-end justify-center rounded-xl bg-sand/70 px-6 pt-5 sm:h-40">
                  <Illustration name={s.art as IllustrationName} sizes="(min-width: 768px) 280px, 80vw" className="max-h-full w-auto" />
                </div>
                <span className="flex size-10 items-center justify-center rounded-full bg-ink font-display text-lg font-bold tabular-nums text-white">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.short}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Why it matters: a teaser only. The full story (cost + who it's for) lives on /why-propsights. */}
      <section className="bg-sand">
        <div className={`${container} grid gap-8 py-14 sm:py-20 lg:grid-cols-[1.3fr_1fr] lg:items-end`}>
          <div>
            <h2 className={h2}>{stakes.title}</h2>
            <p className="mt-4 max-w-2xl text-lg text-muted">{stakes.intro}</p>
          </div>
          <div className="lg:justify-self-end">
            <p className="text-muted">
              Built for {audiences.map((a) => a.name.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}.
            </p>
            <Link href="/why-propsights" className={`${link} inline-flex h-11 items-center`}>
              Why owners choose Propsights
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing teaser. Full prices live on /plans. */}
      <section>
        <div className={`${container} flex flex-col gap-6 py-14 md:flex-row md:items-center md:justify-between`}>
          <div>
            <h2 className="text-3xl font-bold">Plans from ${fromMonthly} a month, billed yearly.</h2>
            <p className="mt-2 text-lg text-muted">
              Plans for 1 to 16 properties, and Enterprise for larger portfolios. Every plan starts with a free trial.
            </p>
          </div>
          <Link href="/plans" className={btnOutline("lg")}>
            Compare plans
          </Link>
        </div>
      </section>

      {/* Final call to action */}
      <section className="bg-ink text-white">
        <div className={`${container} py-14 sm:py-20 lg:py-24`}>
          <h2 className="max-w-2xl text-[clamp(2rem,5vw,3.6rem)] font-bold leading-[1.05]">
            Don&rsquo;t just own property. Be in control.
          </h2>
          <p className="mt-4 text-lg text-white/75">Start free. Your first property takes a few minutes.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/signup" className={btnGold("lg")}>
              Start free trial
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Book a demo
            </Link>
          </div>
        </div>
      </section>

    </>
  );
}

import { Fragment, type CSSProperties } from "react";
import Link from "next/link";
import { audiences, mainFeatures, plans, yearly } from "@/content/site";
import { artFrame, btnGold, container, link } from "@/lib/ui";
import { IntegrationsMarquee } from "@/components/integrations-marquee";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { StepStory } from "@/components/home/step-story";
import { HeroFilm } from "@/components/home/hero-film";
import { HeroScene } from "@/components/home/hero-scene";
import { BookletArt } from "@/components/home/booklet-art";
import { BackToTop, SectionSnap } from "@/components/home/section-snap";

const fromMonthly = Math.round(yearly(plans[0].quarterly) / 12);

/*
 * Home (owner, 20 Dec 2026), following the flow of spaceship.com in our own theme:
 *   hero (words + vector house) → film → three full-height statements → "everything around your property" cards →
 *   a sticky four-step story → the quarterly area booklet → meet your AI assistant → who it is for → security → questions → one closing call.
 * Big type, one short line each, lots of air between sections. Vector art only, no photos.
 */

const statements = [
  { title: "Every paper, in one place.", line: "Receipts, leases and reports, sorted as they arrive." },
  { title: "Know what moves your value.", line: "Sales, rents and plans near you, with sources." },
  { title: "Never miss a renewal.", line: "Checks, repairs and dates come to you in time." },
];

const cards = mainFeatures.items.map((f) => ({ id: f.id, eyebrow: f.eyebrow, title: f.headline, line: f.line, art: f.art }));

// "Who is it for" and "Is my data safe" moved into their own sections, so they are not said twice.
const faqs = [
  { q: "Do I need to be good with computers?", a: "No. Add your address, connect an app if you like, and Propsights does the sorting." },
  { q: "Can my accountant see my records?", a: "Yes, if you invite them. They get view-only access and you can remove it any time." },
  { q: "What does it cost?", a: `Plans start from $${fromMonthly} a month, billed yearly. Every plan starts with a free trial.` },
  // From the quarterly booklet kit and the step 8 report brief in `documents/` (20 Dec 2026).
  {
    q: "Where do the area facts come from?",
    a: "Public sources like government records, market data, local news and planning notices. Each fact shows its source. Figures that disagree are flagged, and anything we can't find is left out, never guessed.",
  },
  {
    q: "Is the area report financial advice?",
    a: "No. The \u201cwhat it could mean\u201d notes are our AI's reading of public evidence. Check with a licensed professional before you act.",
  },
];

// What is inside each quarterly booklet (documents/propsights-booklet-*.zip, 20 Dec 2026). One short line each.
const bookletParts = [
  { title: "Prices and rents", line: "This quarter's numbers, and how they moved." },
  { title: "Roads and projects", line: "What is being built and changed near you." },
  { title: "What changed", line: "Every number set against your last issue." },
  { title: "What it could mean", line: "A plain reading of the evidence. Not advice." },
];

// One system for every section below the statements (20 Dec 2026).
const sec = `ps-bloom ${container} py-24 sm:py-32`; // container + section padding
const h2 = "max-w-[16ch] text-[clamp(2.2rem,4.6vw,3.4rem)] font-medium leading-[1.06]"; // every heading, left aligned
const lead = "mt-5 max-w-[44ch] text-lg"; // the one line under a heading
const content = "mt-14"; // heading block → cards
const grid = "grid gap-6 md:grid-cols-3"; // one grid gap
const split = "grid gap-14 lg:grid-cols-2 lg:items-center"; // words left, picture or chat right
const card = "rounded-[var(--radius)] border border-line bg-white p-6 sm:p-8"; // one card style
const h3 = "text-2xl font-medium leading-snug text-ink";

// The headline arrives word by word; "managed in one place." is the gold accent line.
const heroWords = "Your whole property, managed in one place.".split(" ");
const heroSplit = 3;

export default function HomePage() {
  return (
    <div className="ps-home">
      <SectionSnap />
      <BackToTop />
      {/* 1. Hero (20 Dec 2026): words left, a vector house with three small floating cards right
          (picture first on phones). One headline, one line, one gold action. */}
      <section className="ps-home-hero">
        <div className={`${container} grid items-center gap-6 pb-14 pt-6 sm:pt-10 lg:grid-cols-[1.12fr_1fr] lg:gap-10 lg:pb-20 lg:pt-16`}>
          <div className="order-2 text-center lg:order-1 lg:text-left">
            <h1 className="mx-auto max-w-[15ch] text-[clamp(2.4rem,4.4vw,3.45rem)] font-medium leading-[1.06] text-ink lg:mx-0 lg:max-w-none">
              {heroWords.map((w, k) => (
                <Fragment key={k}>
                  {k === heroSplit && <br className="hidden sm:inline" />}
                  <span className={`ps-word ${k >= heroSplit ? "text-gold-text" : ""}`} style={{ "--i": k } as CSSProperties}>
                    {w}
                  </span>{" "}
                </Fragment>
              ))}
            </h1>
            <p
              className="ps-hero-rise mx-auto mt-5 max-w-[34ch] text-lg leading-relaxed text-body sm:text-xl lg:mx-0"
              style={{ "--d": "520ms" } as CSSProperties}
            >
              Papers, repairs, rent and local news. Your AI assistant keeps it all in order.
            </p>
            <div
              className="ps-hero-rise mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 lg:justify-start"
              style={{ "--d": "650ms" } as CSSProperties}
            >
              <Link href="/signup" className={btnGold("lg")}>
                Start free trial
              </Link>
              <Link href="/demo" className={`${link} inline-flex h-11 items-center text-base`}>
                Book a demo
              </Link>
            </div>
          </div>
          <div className="order-1 mx-auto w-full max-w-[420px] sm:max-w-[500px] lg:order-2 lg:max-w-none">
            <HeroScene />
          </div>
        </div>
        {/* The whole idea in about two minutes, made with Remotion and Three.js (see hero-film.tsx).
            Full screen on white (owner, 21 Dec 2026): edge to edge and one screen tall from lg up, no tinted card.
            The scroll glides it to fill the screen, and the top bar hides while the film is on screen (site-header.tsx).
            Phones and tablets keep the whole 16:9 picture so nothing is cut off. */}
        <div data-glide-center="" className="bg-white pb-12 lg:pb-0">
          <div className="w-full lg:h-[100svh]">
            <HeroFilm className="block aspect-video h-auto w-full bg-white lg:aspect-auto lg:h-full lg:object-cover" />
          </div>
        </div>
      </section>

      <IntegrationsMarquee />

      {/* 2. Three statements, each with the screen to itself. */}
      <section aria-label="What Propsights does">
        {statements.map((s, i) => (
          <div key={s.title} data-glide="" className={`flex min-h-[70vh] items-center ${i === 1 ? "bg-ink text-white" : ""}`}>
            <div className={`ps-bloom ${container} py-24 text-center`}>
              <h2 className={`mx-auto max-w-[16ch] text-[clamp(2.2rem,6vw,4.6rem)] font-semibold leading-[1.04] ${i === 1 ? "text-white" : "text-ink"}`}>{s.title}</h2>
              <p className={`mx-auto mt-6 max-w-[40ch] text-lg sm:text-xl ${i === 1 ? "text-white/80" : "text-body"}`}>{s.line}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 3–9 (tidied 20 Dec 2026): one system from here to the closing call. Same container, the same
          section padding, left-aligned headings of one size, one card style, one grid gap, one picture size. */}

      {/* 3. Everything around your property: the three main features as three equal cards.
          (The AI card moved out: it repeated "Meet your AI assistant" below.) */}
      <section aria-labelledby="around-h" className="bg-sand">
        <div className={sec}>
          <h2 id="around-h" className={h2}>
            Everything around your property.
          </h2>
          <p className={`${lead} text-body`}>Turn on what you need. Each part works on its own and better together.</p>
          <div className={`${content} ${grid}`}>
            {cards.map((c) => (
              <article key={c.id} className={`${card} flex flex-col`}>
                <div className={artFrame}>
                  <Illustration name={c.art as IllustrationName} sizes="(min-width: 768px) 360px, 90vw" className="max-h-full w-auto" />
                </div>
                <p className="mt-6 text-sm font-medium text-gold-text">{c.eyebrow}</p>
                <h3 className={`mt-2 ${h3}`}>{c.title}</h3>
                <p className="mt-3 text-body">{c.line}</p>
                <Link href={`/features#${c.id}`} className={`${link} mt-auto inline-flex w-fit pt-5`}>
                  See how
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Four steps, told while you scroll. */}
      <section aria-labelledby="steps-h">
        <div className={sec}>
          <h2 id="steps-h" className={h2}>
            Ready in four steps.
          </h2>
          <p className={`${lead} text-body`}>Set up once. Propsights keeps it going.</p>
          <StepStory />
        </div>
      </section>

      {/* 4b. The quarterly area booklet (20 Dec 2026, from documents/): what Area intelligence sends,
          words left and the example issue right. Sand, so the backgrounds keep alternating. */}
      <section aria-labelledby="booklet-h" className="bg-sand">
        <div className={`${sec} ${split}`}>
          <div>
            <h2 id="booklet-h" className={h2}>
              Your suburb, every three months.
            </h2>
            <p className={`${lead} text-body`}>A booklet made for your address, with every source named.</p>
            <ul className="mt-10 grid gap-x-10 gap-y-6 border-t border-line pt-8 sm:grid-cols-2">
              {bookletParts.map((b) => (
                <li key={b.title}>
                  <h3 className="text-lg font-medium text-ink">{b.title}</h3>
                  <p className="mt-1 text-body">{b.line}</p>
                </li>
              ))}
            </ul>
          </div>
          <figure className={card}>
            <div className={artFrame}>
              <BookletArt />
            </div>
            <figcaption className="mt-5 text-sm text-muted">Example issue: Bringelly NSW, summer 2026&ndash;27.</figcaption>
          </figure>
        </div>
      </section>

      {/* 5. Meet your AI assistant: a short example conversation instead of a description. */}
      <section aria-labelledby="ai-h" className="bg-ink text-white">
        <div className={`${sec} ${split}`}>
          <div>
            <h2 id="ai-h" className={`${h2} text-white`}>
              Meet your AI assistant.
            </h2>
            <p className={`${lead} text-white/80`}>Ask in your own words. It answers from your records.</p>
          </div>
          <div className="space-y-4 rounded-[var(--radius)] border border-white/10 bg-white/[0.06] p-6 sm:p-8" aria-label="Example conversation">
            <p className="ml-auto w-fit max-w-[85%] rounded-[var(--radius)] bg-gold px-4 py-3 text-ink">When is my smoke alarm check due?</p>
            <p className="w-fit max-w-[85%] rounded-[var(--radius)] bg-white px-4 py-3 leading-relaxed text-ink">
              On 10 March. I&rsquo;ve added a reminder a week before, and your property manager can see it.
            </p>
            <p className="ml-auto w-fit max-w-[85%] rounded-[var(--radius)] bg-gold px-4 py-3 text-ink">How much did I spend on repairs this year?</p>
            <p className="w-fit max-w-[85%] rounded-[var(--radius)] bg-white px-4 py-3 leading-relaxed text-ink">$2,140 across 4 jobs. The receipts are in Documents, ready for your accountant.</p>
          </div>
        </div>
      </section>

      {/* 6. Who it's for: three owners, one line each. "Australia and the USA" moved here from the questions. */}
      <section aria-labelledby="who-h" className="bg-sand">
        <div className={sec}>
          <h2 id="who-h" className={h2}>
            Made for owners like you.
          </h2>
          <p className={`${lead} text-body`}>Home owners and investors in Australia and the USA, with one property or many.</p>
          <ul className={`${content} ${grid}`}>
            {audiences.map((a) => (
              <li key={a.name} className={card}>
                <h3 className={h3}>{a.name}</h3>
                <p className="mt-3 text-body">{a.answer}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7. Security: one line, one link, one picture. "Is my data safe?" moved here from the questions. */}
      <section aria-labelledby="safe-h">
        <div className={`${sec} ${split}`}>
          <div>
            <h2 id="safe-h" className={h2}>
              Your records stay yours.
            </h2>
            <p className={`${lead} text-body`}>Never sold or used to train AI. Backups are encrypted, and you can export or delete everything any time.</p>
            <Link href="/security" className={`${link} mt-8 inline-flex`}>
              How we keep it safe
            </Link>
          </div>
          <div className={artFrame}>
            <Illustration name="security" sizes="(min-width: 1024px) 540px, 90vw" className="max-h-full w-auto" />
          </div>
        </div>
      </section>

      {/* 8. Questions. */}
      <section aria-labelledby="faq-h" className="bg-sand">
        <div className={`${sec} grid gap-14 lg:grid-cols-2 lg:items-start`}>
          <h2 id="faq-h" className={h2}>
            Questions, answered.
          </h2>
          <div className="divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-2xl leading-none text-gold-text transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="max-w-[60ch] pb-6 text-body">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 9. One closing call. The price lives in the questions, so here it is just the action and a link. */}
      <section aria-labelledby="end-h" className="bg-ink text-white">
        <div className={sec}>
          <h2 id="end-h" className={`${h2} text-white`}>
            Be in control of your property.
          </h2>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/signup" className={btnGold("lg")}>
              Start free trial
            </Link>
            <Link
              href="/plans"
              className="inline-flex h-11 items-center font-semibold text-white underline-offset-4 hover:text-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Compare plans
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

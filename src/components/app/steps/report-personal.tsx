"use client";

import Link from "next/link";
import { ArrowRight, Bell, CalendarClock, Download, FileText, ImageIcon, Plug, Target, UserRound } from "lucide-react";
import { intentions, topics } from "@/content/onboarding";
import { firstName, formatMoney, type AppState, type Country } from "@/lib/app-store";
import { btnGold, btnOutline, cn } from "@/lib/ui";

/*
 * The personal layer of the AI report (owner, 19 Dec 2026: "add the user's details so they say wow").
 * Built from research (see knowladges/13-report-wow-research.md):
 * - a personal narrative summary first, detail after (ACEEE report review);
 * - the value as a likely range, not one hard number (ranges raised trust in AI estimates; Zillow shows a range);
 * - "you vs your suburb" comparison, like Spotify Wrapped's identity and comparison;
 * - what the user gave us, shown back to them (IKEA effect: people value what they helped build);
 * - the most useful next step first (Homebot's monthly report), tied to the goals they picked;
 * - a strong ending (peak-end rule): when the next report comes, and a PDF to keep.
 * Every figure is demo data, labelled as such.
 */

const numOf = (v: string) => parseFloat(v.replace(/[^\d.]/g, "")) || 0;
const round = (n: number, to: number) => Math.round(n / to) * to;
/** A stable 0–1 number from the address, so each home gets its own (repeatable) demo figures. */
const seed01 = (word: string) => {
  let h = 7;
  for (const c of word) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 1000) / 1000;
};
/** Tidy what people type: "YASINDU" → "Yasindu", "a,b,c" → "A, B, C". */
export const tidy = (text: string) =>
  text
    .replace(/\s*,\s*/g, ", ")
    .toLowerCase()
    .replace(/(^|[\s,-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    .trim();

export type PersonalFigures = ReturnType<typeof personalFigures>;

/** One consistent set of numbers for this user's home, derived from the suburb figures and their answers. */
export function personalFigures(s: AppState, medianPrice: string, medianRent: string) {
  const p = s.property;
  const country = p?.country ?? "AU";
  const beds = p?.beds || 3;
  const median = numOf(medianPrice) || 1_000_000;
  const rentMedian = numOf(medianRent) || 800;
  // Use the owner's own estimate when it is realistic for the area; otherwise size it from the suburb median.
  const own = p?.value && p.value > median * 0.25 && p.value < median * 4 ? p.value : null;
  const r = seed01(`${p?.street ?? ""}${p?.suburb ?? ""}`);
  // Each home sits a little above or below the median (demo), so "you vs your suburb" says something.
  const estimate = round(own ? own * 1.042 : median * (0.66 + 0.09 * beds + 0.16 * r), 1000);
  const low = round(estimate * 0.94, 1000);
  const high = round(estimate * 1.06, 1000);
  const yearGain = round(estimate - estimate / 1.042, 500);
  const rent = round(rentMedian * (0.66 + 0.1 * beds + 0.12 * r), 10);
  const vsMedian = Math.round((estimate / median - 1) * 100);
  return { country, beds, median, estimate, low, high, own, yearGain, rent, rentMedian, vsMedian };
}

const money = (n: number, country: Country) => formatMoney(n, country);

/** "Your home, in one minute": a short story written for this person, and the value as a likely range. */
export function PersonalSummary({ s, f, suburb, home, d }: { s: AppState; f: PersonalFigures; suburb: string; home: string; d: () => React.CSSProperties }) {
  const name = tidy(firstName(s));
  const street = s.property?.street ? tidy(s.property.street) : "";
  const role = s.intention;
  const roleLine =
    role === "investor"
      ? `As an investor, the quickest win is your next lease renewal: homes like yours rent for about ${money(f.rent, f.country)} a week.`
      : role === "owner-occupier"
        ? `Because you live there, your equity is the story: on our estimate it grew about ${money(f.yearGain, f.country)} in the last year.`
        : role === "portfolio"
          ? `Across a portfolio, this home is ${f.vsMedian >= 0 ? "above" : "below"} the suburb median, which makes it a useful benchmark for the rest.`
          : `For the owners you look after, homes like this are selling faster than last year, so timing matters.`;
  const pos = Math.min(100, Math.max(0, ((f.estimate - f.low) / (f.high - f.low)) * 100));
  const ownPos = f.own ? Math.min(100, Math.max(0, ((f.own - f.low) / (f.high - f.low)) * 100)) : null;

  return (
    <section className="ps-ai-in grid gap-4 lg:grid-cols-[1.15fr_1fr]" style={d()}>
      <div className="bg-white px-5 py-5 shadow-[0_0_0_1px_var(--line)]">
        <p className="text-sm font-semibold text-gold-text">Your home, in one minute</p>
        <p className="mt-3 max-w-[65ch] text-lg leading-[1.6] text-ink">
          {name !== "there" ? `${name}, your` : "Your"} {home}
          {street ? ` on ${street}` : ""} is in a part of {suburb} where prices are still rising, and homes are selling faster than last year.
        </p>
        <p className="mt-2 max-w-[65ch] text-base leading-[1.6] text-body">{roleLine}</p>
      </div>

      {/* The value as a likely range (research: ranges build trust in AI estimates). */}
      <div className="bg-ink px-5 py-5 text-white">
        <p className="text-sm font-semibold text-gold">Propsights estimate</p>
        <p className="mt-2 text-4xl font-black tabular-nums tracking-tight">{money(f.estimate, f.country)}</p>
        <p className="mt-1 text-sm text-white/85">
          Likely between {money(f.low, f.country)} and {money(f.high, f.country)}
        </p>
        <div className="relative mt-5 h-2 rounded-full bg-white/15">
          <span className="absolute inset-y-0 left-[8%] right-[8%] rounded-full bg-gold/40" />
          <span className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-gold" style={{ left: `${8 + pos * 0.84}%` }} />
          {ownPos !== null ? (
            <span className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${8 + ownPos * 0.84}%` }} />
          ) : null}
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/85">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-gold" /> Our estimate
          </span>
          {f.own ? (
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-0.5 bg-white" /> Your estimate, {money(f.own, f.country)}
            </span>
          ) : null}
          <span className="text-gold">Up about {money(f.yearGain, f.country)} in 12 months</span>
        </p>
        <p className="mt-4 border-t border-white/15 pt-3 text-sm text-white/80">Based on recent sales near you and homes like yours. Demo figures.</p>
      </div>
    </section>
  );
}

/** You vs your suburb: three side-by-side comparisons (Wrapped-style identity and comparison). */
export function YouVsSuburb({ f, suburb, d }: { f: PersonalFigures; suburb: string; d: () => React.CSSProperties }) {
  const rows = [
    { label: "Value", you: f.estimate, them: f.median, fmt: (n: number) => money(n, f.country) },
    { label: "Weekly rent", you: f.rent, them: f.rentMedian, fmt: (n: number) => money(n, f.country) },
    { label: "Bedrooms", you: f.beds, them: 3, fmt: (n: number) => String(n) },
  ];
  return (
    <section className="ps-ai-in" style={d()}>
      <p className="text-sm font-semibold text-gold-text">Your home vs {suburb}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {rows.map((r, k) => {
          const max = Math.max(r.you, r.them) || 1;
          const diff = Math.round((r.you / (r.them || 1) - 1) * 100);
          return (
            <div key={r.label} className="bg-[#F6F4F0] px-4 py-4">
              <p className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold text-muted">{r.label}</span>
                <span className={cn("text-sm font-bold tabular-nums", diff >= 0 ? "text-gold-text" : "text-muted")}>
                  {r.label === "Bedrooms" ? (diff === 0 ? "Typical" : diff > 0 ? "Bigger" : "Smaller") : `${diff >= 0 ? "+" : ""}${diff}% vs median`}
                </span>
              </p>
              {[
                { who: "Yours", n: r.you, cls: "bg-gold" },
                { who: "Suburb", n: r.them, cls: "bg-ink/25" },
              ].map((b, j) => (
                <div key={b.who} className="mt-2.5">
                  <p className="flex justify-between text-sm text-ink">
                    <span>{b.who}</span>
                    <span className="font-semibold tabular-nums">{r.fmt(b.n)}</span>
                  </p>
                  <span className="mt-1 block h-2 bg-white">
                    <span
                      className={cn("ps-bar-grow-x block h-full", b.cls)}
                      style={{ width: `${(b.n / max) * 100}%`, "--i": k * 2 + j } as React.CSSProperties}
                    />
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** What the user gave us, shown back (IKEA effect): every answer is visibly part of the report. */
export function BuiltFromYou({ s, d }: { s: AppState; d: () => React.CSSProperties }) {
  const role = intentions.find((i) => i.id === s.intention)?.title;
  const watched = topics.filter((t) => s.intelligence.topics.includes(t.id)).map((t) => t.short);
  const items = [
    { icon: Target, value: role ?? "Owner", label: s.goals.length ? `${s.goals.length} goal${s.goals.length === 1 ? "" : "s"} shaped this report` : "Your role shaped this report" },
    { icon: FileText, value: String(s.documents.length), label: s.documents.length === 1 ? "document read" : "documents read" },
    { icon: ImageIcon, value: String(s.photos.length), label: s.photos.length === 1 ? "photo of your home" : "photos of your home" },
    { icon: UserRound, value: s.accountant.invited ? s.accountant.name.split(" ")[0] || "Invited" : "Not yet", label: "your accountant" },
    { icon: Bell, value: s.intelligence.on ? String(watched.length) : "Off", label: s.intelligence.on ? "topics we watch for you" : "area updates" },
    { icon: Plug, value: String(s.connected.length), label: s.connected.length === 1 ? "app connected" : "apps connected" },
  ];
  return (
    <section className="ps-ai-in" style={d()}>
      <p className="text-sm font-semibold text-gold-text">Built from what you told us</p>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((it) => (
          <li key={it.label} className="flex items-center gap-3 bg-[#F6F4F0] px-4 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-white">
              <it.icon aria-hidden="true" className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-black leading-tight text-ink">{it.value}</span>
              <span className="block text-sm leading-snug text-body">{it.label}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The most useful next steps first, matched to the goals picked in step 2 (Homebot: lead with the actionable). */
export function NextMoves({ s, f, d }: { s: AppState; f: PersonalFigures; d: () => React.CSSProperties }) {
  const acc = s.accountant.invited ? s.accountant.name.split(" ")[0] : "";
  const all: { goal: string; title: string; text: string; href: string; cta: string }[] = [
    {
      goal: "Prepare accountant-ready reports",
      title: acc ? `Your tax pack for ${acc} builds itself` : "Invite your accountant",
      text: acc ? "Receipts and reports collect in one place, ready for tax time." : "Everything in one place makes their work easier.",
      href: acc ? "/dashboard" : "/onboarding/5",
      cta: acc ? "See your records" : "Invite",
    },
    {
      goal: "Collect and organise expenses",
      title: s.connected.length ? "Receipts now file themselves" : "Connect your email",
      text: s.connected.length ? `From ${s.connected.join(", ")}.` : "Receipts and invoices get filed for you.",
      href: "/integrations",
      cta: s.connected.length ? "Manage apps" : "Connect",
    },
    {
      goal: "Track my property's value",
      title: `Watch your ${money(f.estimate, f.country)} estimate`,
      text: "We update it as new sales come in near you.",
      href: "/properties",
      cta: "Open property",
    },
    {
      goal: "Remind me about tasks and renewals",
      title: "Add your next renewal",
      text: "Insurance, rates or lease: we remind you before it's due.",
      href: "/tasks",
      cta: "Add a reminder",
    },
    {
      goal: "Research suburbs for investment",
      title: "Ask the AI about another suburb",
      text: "Compare prices, rents and growth side by side.",
      href: "/assistant",
      cta: "Ask now",
    },
    {
      goal: "Keep documents in one place",
      title: s.documents.length ? "Your documents are safe here" : "Add your first document",
      text: "Leases, insurance and rates notices, all in one place.",
      href: "/properties",
      cta: s.documents.length ? "View documents" : "Upload",
    },
  ];
  const picked = all.filter((a) => s.goals.includes(a.goal));
  const moves = [...picked, ...all.filter((a) => !picked.includes(a))].slice(0, 3);
  return (
    <section className="ps-ai-in" style={d()}>
      <p className="text-sm font-semibold text-gold-text">Your next 3 moves</p>
      <ol className="mt-3 grid gap-3 sm:grid-cols-3">
        {moves.map((m, k) => (
          <li key={m.title} className="flex flex-col bg-white px-4 py-4 shadow-[0_0_0_1px_var(--line)]">
            <span className="text-3xl font-black tabular-nums leading-none text-gold-text">{String(k + 1).padStart(2, "0")}</span>
            <span className="mt-3 text-base font-bold text-ink">{m.title}</span>
            <span className="mt-1 flex-1 text-[15px] leading-snug text-body">{m.text}</span>
            <Link href={m.href} className={cn(btnOutline("sm"), "mt-4 self-start print:hidden")}>
              {m.cta}
              <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A strong ending (peak-end rule): when the next report arrives, and the report to keep. */
export function ReportEnding({ s, onClose, d }: { s: AppState; onClose: () => void; d: () => React.CSSProperties }) {
  const months = s.intelligence.frequency === "Quarterly" ? 3 : 1;
  const next = new Date();
  next.setMonth(next.getMonth() + months, 1);
  const when = next.toLocaleDateString("en-AU", { day: "numeric", month: "long" });
  return (
    <section className="ps-ai-in -mx-6 flex flex-col gap-5 bg-gold px-6 py-7 text-ink sm:-mx-8 sm:flex-row sm:items-center sm:px-8" style={d()}>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-gold">
        <CalendarClock aria-hidden="true" className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-2xl leading-tight">Your next report arrives {when}.</p>
        <p className="mt-1 text-sm">
          {s.intelligence.on ? "We keep watching your area and tell you what changes." : "Turn on area updates to get it automatically."}
        </p>
      </div>
      <div className="flex shrink-0 gap-2 print:hidden">
        <button type="button" className={cn(btnOutline("md"), "border-ink/30 bg-white/70")} onClick={() => window.print()}>
          <Download aria-hidden="true" className="size-4" />
          Save as PDF
        </button>
        <button type="button" className={cn(btnGold("md"), "bg-ink text-white hover:bg-ink/90")} onClick={onClose}>
          Go to dashboard
        </button>
      </div>
    </section>
  );
}

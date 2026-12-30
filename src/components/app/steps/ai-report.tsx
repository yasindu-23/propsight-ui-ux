"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import brandLogo from "../../../../public/brand/propsights-logo.png";
import { ArrowRight, Check, CloudSun, FileSearch, House, Landmark, LineChart, MapPinned, Newspaper, PenLine, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { intentions, sampleReport, topics } from "@/content/onboarding";
import { firstName, type AppState, type Property } from "@/lib/app-store";
import { btnGold, btnOutline, cn } from "@/lib/ui";
import { BuiltFromYou, NextMoves, PersonalSummary, personalFigures, ReportEnding, tidy, YouVsSuburb } from "./report-personal";
import { SOURCE_STAGGER, SuburbScan3D } from "./suburb-scan-3d";

/*
 * Step 9: See AI in action.
 * Owner: this is the selling point. The user watches Propsights AI *generate* their report from the answers
 * they just gave (about 23 seconds, including the ready moment), in a minimal, professional way that reads as an advanced system.
 * Then the sourced report appears.
 *
 * One clock (elapsed ms, local to <Analysis> so only that panel re-renders) drives everything:
 *   0.0–3.5s    getting to know your home     (3D: camera glides in, scan rings pulse from the home)
 *   3.5–8.0s    gathering trusted information (3D: source nodes rise, arcs grow home, data packets travel;
 *               owner: one document per source flies in, is read beside the home, then drops into "Your file";
 *               then the file is processed in a card beside it: read (8–12s), checked (12–16s),
 *               and turned into "Your report" as it is written (16–21s))
 *   8.0–12.2s   comparing homes like yours    (3D: a warm value heatmap washes the blocks; sold homes rise in gold)
 *   12.2–16.2s  double-checking every fact    (3D: arcs brighten, packets speed up)
 *   16.2–21.3s  writing your report
 *   21.3–23.6s  "Your report is ready": gold tick pops with a ring and sparks, text rises in (held ~2s)
 *   23.2–23.6s  the panel softly fades, shrinks and blurs out; the report glides up and sharpens in
 * Each source keeps one colour everywhere (3D arc, packet, node and its log dot), like a legend.
 * The 3D scene is Three.js (./suburb-scan-3d.tsx); without WebGL the flat radar is used instead.
 * Reduced motion: the report shows at once.
 */

const TOTAL = 23_600;
const PHASES = [0, 3500, 8000, 12200, 16200, 21300] as const; // start of each phase; the last is "done"

const titleCase = (t: string) => t.replace(/\b\w/g, (c) => c.toUpperCase());
const listText = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** Small stable number from a word, so the same suburb always shows the same numbers. */
const seeded = (word: string, min: number, max: number) => {
  let h = 0;
  for (const c of word) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return min + (h % (max - min + 1));
};

const noopSubscribe = () => () => {};
const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The 4 sources. Each keeps one theme colour everywhere (3D and list), so the scene reads like a legend. */
const SOURCES = [
  { icon: Landmark, label: "Government records", checks: "Title, zoning and rates", a: -58, color: "#1B1F26" },
  { icon: LineChart, label: "Market data", checks: "Prices in your street", a: 28, color: "#EE9F3A" },
  { icon: Newspaper, label: "Local news", checks: "News that affects value", a: 142, color: "#C9731C" },
  { icon: MapPinned, label: "Planning notices", checks: "New builds near you", a: 218, color: "#8C8478" },
  { icon: CloudSun, label: "Weather and environment", checks: "Rain, heat and air quality", a: 290, color: "#B7791F" },
];
/** When each source is checked: matches the moment its 3D arc reaches the home (see suburb-scan-3d). */
const sourceCheckedAt = (i: number) => PHASES[1] + 1600 + i * SOURCE_STAGGER;

/** One document per source (same order and colour as SOURCES): what the AI gathers into the user's file. */
const DOCS = ["Title and rates", "Recent sales", "News article", "Planning notice", "Weather report"];
/** Each document flies for 2.2s; it is read beside the home at ~45%, the moment its source is ticked. */
const DOC_FLIGHT = 2200;
const docStartAt = (i: number) => sourceCheckedAt(i) - DOC_FLIGHT * 0.45;


/**
 * Owner (19 Dec 2026): the AI report is no longer an onboarding step. "Finish setup" opens it full screen
 * (/report): the generation animation, then the report. "Go to dashboard" (or Esc) goes on to the dashboard.
 */
export function AiReportScreen({ s, onClose }: { s: AppState; onClose: () => void }) {
  const p = s.property;
  const suburb = p?.suburb ? titleCase(p.suburb) : "your suburb";
  const report = useMemo(() => sampleReport(suburb, p?.country ?? "AU"), [suburb, p?.country]);
  const role = intentions.find((i) => i.id === s.intention);
  const chosen = topics.filter((t) => s.intelligence.topics.includes(t.id));
  const watch = chosen.length ? chosen : topics.filter((t) => t.popular);
  const insights = report.insights.filter((i) => watch.some((t) => t.id === i.topic)).slice(0, 3);
  const sales = seeded(suburb, 18, 46);
  const home = p ? [p.beds ? `${p.beds} bed` : "", (p.type || "home").toLowerCase()].filter(Boolean).join(" ") : "your home";

  // Only the view lives here; the 14s clock lives inside <Analysis>, so this step does not re-render every tick.
  const [view, setView] = useState<"analysing" | "report">(() => (reduceMotion() ? "report" : "analysing"));
  const [run, setRun] = useState(0);

  // Esc closes the finished report (not the animation: that is the report being written).
  useEffect(() => {
    if (view !== "report") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, onClose]);

  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return null;

  if (view === "analysing") {
    return <Analysis key={run} suburb={suburb} home={home} sales={sales} role={role?.title} onDone={() => setView("report")} />;
  }

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Your AI report" className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-white print:static print:overflow-visible">
      <header className="sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Image src={brandLogo} alt="Propsights" className="h-7 w-auto max-w-none" sizes="160px" />
          <button type="button" className={btnGold("md")} onClick={onClose}>
            Go to dashboard
            <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
          </button>
        </div>
      </header>
      <div className="mx-auto w-full max-w-[1040px] px-5 py-6 sm:px-8 sm:py-10">
        <Report
          s={s}
          onClose={onClose}
          suburb={suburb}
          home={home}
          focus={watch.map((t) => t.short.toLowerCase())}
          role={role?.title}
          stats={report.stats}
          insights={insights}
          sales={sales}
          onAgain={() => {
            if (reduceMotion()) return;
            setRun((r) => r + 1);
            setView("analysing");
          }}
        />
      </div>
    </div>,
    document.body,
  );
}

/** The same animation on its own, for making a new report later on (Area Intelligence). Calls `onDone` when it ends. */
export function ReportAnimation({ s, p, onDone }: { s: AppState; p: Property; onDone: () => void }) {
  const suburb = titleCase(p.suburb);
  const home = [p.beds ? `${p.beds} bed` : "", (p.type || "home").toLowerCase()].filter(Boolean).join(" ");
  return <Analysis suburb={suburb} home={home} sales={seeded(suburb, 18, 46)} role={intentions.find((i) => i.id === s.intention)?.title} onDone={onDone} />;
}

/* ---------- The analysis: 3D scan, and in plain words what Propsights AI is doing for you ---------- */

/*
 * Owner: no technical details (no counters, no "conflicts", no data-point numbers). Show that the AI is
 * powerful and, in plain words, what it is doing for the user, so they trust the report.
 * Patterns from Google's AI products (staged status, soft glow, shimmer before the answer), theme colours only.
 * Not skippable: this is the report being written; it ends on its own.
 */
function Analysis({ suburb, home, sales, role, onDone }: { suburb: string; home: string; sales: number; role?: string; onDone: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);
  const [no3d, setNo3d] = useState(false);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    startRef.current = performance.now();
    const iv = window.setInterval(() => {
      const t = performance.now() - startRef.current;
      setElapsed(Math.min(TOTAL, t));
      if (t >= TOTAL) {
        window.clearInterval(iv);
        doneRef.current();
      }
    }, 100);
    return () => window.clearInterval(iv);
  }, []);

  const phase = PHASES.findLastIndex((t) => elapsed >= t); // 0–4 working, 5 done
  const asRole = role ? `as ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role.toLowerCase()}` : "";

  // Each stage: what the AI is doing, and in plain words what that means for you.
  const stages = [
    { title: "Getting to know your home", text: `Your ${home}${asRole ? `, and what you want from it ${asRole}` : ""}.` },
    { title: "Gathering trusted information", text: "Government records, market data, local news, planning notices, weather and environment." },
    { title: "Comparing homes like yours", text: `${sales} homes near you that sold recently.` },
    { title: "Double-checking every fact", text: "Only what trusted sources agree on goes in your report." },
    { title: "Writing your report", text: `In plain words, about what matters to you${asRole ? ` ${asRole}` : ""}.` },
  ];

  // Full screen (owner): no card border; the analysis takes over the whole screen, then fades away to the report.
  // Rendered into <body> so no transformed parent can trap the fixed layer.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return null;
  const leaving = elapsed >= TOTAL - 400;

  return createPortal(
    <section
      aria-live="polite"
      aria-busy={phase < 5}
      aria-label="Propsights AI is writing your report"
      className={cn(
        "fixed inset-0 z-50 flex flex-col overflow-hidden bg-white",
        leaving ? "ps-analysis-out" : "ps-ready-fade",
      )}
    >
      {/* A thin bar across the very top fills over the whole run. */}
      <div className="h-[3px] shrink-0 bg-line">
        <div className="h-full origin-left bg-gold transition-transform duration-100 ease-linear" style={{ transform: `scaleX(${elapsed / TOTAL})` }} />
      </div>

      {/* Status: the Propsights logo (owner: our brand, not a Gemini-like mark), then one shimmering line per stage. */}
      <header className="shrink-0 px-6 pt-6 sm:px-12 sm:pt-8">
        <Image src={brandLogo} alt="Propsights" priority className="h-7 w-auto max-w-none sm:h-8" sizes="180px" />
        <div className="mt-4 min-w-0">
          <p key={phase} className="ps-ai-in truncate text-xl font-semibold sm:text-2xl">
            <span className={phase < 5 ? "ps-shimmer-text" : "text-ink"}>
              {phase < 5 ? `${stages[phase].title}…` : "Your report is ready"}
            </span>
          </p>
          <p className="text-sm text-muted">Propsights AI is building a report just for you</p>
        </div>
      </header>

      {/* Owner: the 3D scan on the left and the report being made on the right, side by side, both fully visible.
          The stage text list was removed: the status line above says what is happening.
          [container-type:size] lets the documents fly from the scene to the file in screen-relative units. */}
      <div className="relative flex min-h-0 flex-1 flex-col [container-type:size] sm:flex-row">
        <div className="relative min-h-0 flex-1">
          {no3d ? (
            <div className="flex h-full items-center justify-center p-6">
              <div className="w-full max-w-md">
                <Radar phase={phase} sales={sales} />
              </div>
            </div>
          ) : (
            <SuburbScan3D
              seed={suburb}
              sales={sales}
              startRef={startRef}
              timeline={{ total: TOTAL, phases: PHASES }}
              sourceColors={SOURCES.map((x) => x.color)}
              onFail={() => setNo3d(true)}
            />
          )}
        </div>

        <div className="flex shrink-0 items-center justify-center px-6 pb-8 sm:w-[380px] sm:pb-0 sm:pr-12 lg:w-[420px]">
          <ReportBuild elapsed={elapsed} phase={phase} />
        </div>
      </div>

      {/* The payoff: "Your report is ready", then the whole layer fades away to the report. */}
      {phase === 5 ? (
        <div className="ps-ready-fade absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80 px-6 text-center backdrop-blur-[4px]">
          <span className="relative flex size-20 items-center justify-center">
            <span aria-hidden="true" className="ps-ready-ring absolute inset-0 rounded-full border-2 border-gold" />
            <span aria-hidden="true" className="ps-ready-ring absolute inset-0 rounded-full border border-gold [animation-delay:0.5s]" />
            {Array.from({ length: 10 }, (_, k) => (
              <span
                key={k}
                aria-hidden="true"
                className="ps-ready-spark absolute left-1/2 top-1/2 -ml-1 -mt-1 size-2 rounded-full bg-gold"
                style={{ "--a": `${k * 36 + 18}deg` } as React.CSSProperties}
              />
            ))}
            <span className="ps-ready-pop relative flex size-20 items-center justify-center rounded-full bg-gold text-white shadow-[0_10px_30px_-6px_color-mix(in_oklab,var(--gold)_70%,transparent)]">
              <Check aria-hidden="true" className="size-10" strokeWidth={3} />
            </span>
          </span>
          <p className="ps-ready-text mt-6 font-serif text-3xl text-ink sm:text-4xl [--d:0.35s]">Your report is ready</p>
          <p className="ps-ready-text mt-2 text-base text-muted [--d:0.5s]">
            Written just for your {home}
          </p>
        </div>
      ) : null}
    </section>,
    document.body,
  );
}

/** When each gathered document is read (comparing) and checked (double-checking), one after another. */
const readAt = (i: number) => PHASES[2] + 500 + i * 650;
const verifiedAt = (i: number) => PHASES[3] + 500 + i * 650;

/**
 * The report being made (owner), in the right column beside the 3D scan:
 * - Gathering: one document per source flies out of the scene (from its side of the home), and drops
 *   into "Your file". --hx/--hy say where the home is from the file (left of it on screens, above it on phones).
 * - Comparing: a card below the file reads each document, with a gold scan line; each gets a tick.
 * - Double-checking: each gets a gold shield, and the file a gold tick.
 * - Writing: the documents slide down into the card, which becomes "Your report", written line by line.
 * Transform and opacity only.
 */
function ReportBuild({ elapsed, phase }: { elapsed: number; phase: number }) {
  const landed = DOCS.filter((_, i) => elapsed >= docStartAt(i) + DOC_FLIGHT).length;
  const merged = phase >= 4;
  return (
    <div className="flex w-full max-w-[320px] flex-col items-center gap-5 [--hx:0px] [--hy:-46cqh] sm:[--hx:-50cqw] sm:[--hy:110px]">
      {/* Your file: nothing shows here (owner: no empty box) until the first document lands. */}
      <div className="flex flex-col items-center gap-2">
        <div className="relative h-[132px] w-[156px]">
          {DOCS.map((name, i) => {
            if (elapsed < docStartAt(i)) return null;
            const src = SOURCES[i];
            const Icon = src.icon;
            const a = (src.a * Math.PI) / 180;
            return (
              <div
                key={name}
                aria-hidden="true"
                className={cn(
                  "absolute bottom-0 left-0 transition-[opacity,translate] duration-700 ease-[var(--ease-smooth)]",
                  merged && "translate-y-[150px] opacity-0",
                )}
                style={{ zIndex: i, transitionDelay: merged ? `${(DOCS.length - 1 - i) * 90}ms` : undefined }}
              >
                <div
                  className="ps-doc-fly"
                  style={
                    {
                      "--sx": `calc(var(--hx) + ${(Math.cos(a) * 30).toFixed(1)}cqw)`,
                      "--sy": `calc(var(--hy) + ${(Math.sin(a) * 30).toFixed(1)}cqh)`,
                      "--mx": `calc(var(--hx) + ${(Math.cos(a) * 9).toFixed(1)}cqw)`,
                      "--my": `calc(var(--hy) + ${(Math.sin(a) * 9).toFixed(1)}cqh)`,
                      "--ex": `${i * 2}px`,
                      "--ey": `${-i * 5}px`,
                      "--er": `${(i % 2 ? 1 : -1) * (1.5 + i)}deg`,
                      animationDuration: `${DOC_FLIGHT}ms`,
                    } as React.CSSProperties
                  }
                >
                  <div className="w-[156px] rounded-[var(--radius)] border border-line bg-white p-3">
                    <span className="block h-[3px] w-full rounded-full" style={{ background: src.color }} />
                    <span className="mt-2 flex items-center gap-1.5">
                      <Icon className="size-4 shrink-0" style={{ color: src.color }} />
                      <span className="truncate text-xs font-semibold text-ink">{name}</span>
                    </span>
                    <span className="mt-2.5 block h-1.5 w-full rounded-full bg-line" />
                    <span className="mt-1.5 block h-1.5 w-4/5 rounded-full bg-line" />
                    <span className="mt-1.5 block h-1.5 w-3/5 rounded-full bg-line" />
                    <span className="mt-1.5 block h-1.5 w-2/3 rounded-full bg-line" />
                  </div>
                </div>
              </div>
            );
          })}
          {landed && phase >= 3 && !merged ? (
            <span className="ps-ai-pop absolute -right-2.5 -top-2.5 z-10 flex size-7 items-center justify-center rounded-full bg-gold text-white">
              <Check className="size-4" strokeWidth={3.5} />
            </span>
          ) : null}
        </div>
        <span className={cn("text-sm font-semibold text-ink transition-opacity duration-500", (merged || !landed) && "opacity-0")}>
          {phase >= 3 ? "Checked" : "Your file"}
        </span>
      </div>

      {/* Processing the file, then the report itself. Space is kept so nothing jumps. */}
      <div className="min-h-[236px] w-full">{phase >= 2 && phase < 5 ? <ProcessCard elapsed={elapsed} phase={phase} /> : null}</div>
    </div>
  );
}

/** Owner: the user's location is never shown during the animation (only in the finished report). */
function ProcessCard({ elapsed, phase }: { elapsed: number; phase: number }) {
  const writing = phase >= 4;
  const title = writing ? "Writing your report" : phase === 3 ? "Checking every fact" : "Reading your file";
  const Icon = writing ? PenLine : phase === 3 ? ShieldCheck : FileSearch;
  return (
    <div className="ps-ai-in w-full rounded-[var(--radius)] border border-line bg-white p-4">
      <p key={title} className="ps-ai-in flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon className="size-4 text-gold-text" />
        <span className="ps-shimmer-text">{title}…</span>
      </p>

      {writing ? (
        <div key="report" className="ps-ai-in mt-3">
          <span className="block h-[3px] w-full rounded-full bg-gold" />
          <p className="mt-2.5 truncate font-serif text-xl leading-tight text-ink">Your property report</p>
          <div className="mt-3 flex items-end gap-1.5" aria-hidden="true">
            {[38, 52, 46, 64, 78].map((h, k) => (
              <span
                key={k}
                className="ps-bar-grow block w-4 rounded-t-[2px] bg-gold/70 last:bg-gold"
                style={{ height: `${h * 0.4}px`, animationDelay: `${300 + k * 120}ms` }}
              />
            ))}
          </div>
          {["w-full", "w-11/12", "w-4/5", "w-full", "w-2/3"].map((w, k) => (
            <span
              key={k}
              className={cn("ps-bar-grow-x mt-2 block h-1.5 rounded-full bg-rule", w)}
              style={{ animationDelay: `${900 + k * 650}ms`, animationDuration: "600ms" }}
            />
          ))}
          <span className="ps-caret mt-1.5 inline-block h-3.5 w-[2px] bg-gold" />
        </div>
      ) : (
        <div className="relative mt-3 overflow-hidden">
          <span aria-hidden="true" className="ps-doc-scan absolute inset-0">
            <span className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-b from-transparent to-gold/20" />
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-gold" />
          </span>
          <ul className="relative space-y-2">
            {DOCS.map((name, i) => {
              const src = SOURCES[i];
              const read = elapsed >= readAt(i);
              const verified = phase >= 3 && elapsed >= verifiedAt(i);
              return (
                <li key={name} className={cn("flex items-center gap-2.5 text-sm transition-colors duration-300", read ? "text-ink" : "text-muted")}>
                  <span className="size-2 shrink-0 rounded-full" style={{ background: src.color }} />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  {verified ? (
                    <ShieldCheck key="v" className="ps-ai-pop size-4 shrink-0 text-gold-text" />
                  ) : read ? (
                    <Check key="r" className="ps-ai-pop size-4 shrink-0" strokeWidth={3} style={{ color: src.color }} />
                  ) : (
                    <span className="size-4 shrink-0" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function Radar({ phase, sales }: { phase: number; sales: number }) {
  // Sale dots at stable spots inside the rings (no randomness between renders).
  const dots = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = ((i * 137.5 + sales * 7) % 360) * (Math.PI / 180);
        const r = 24 + ((i * 29 + sales) % 50);
        return { x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) };
      }),
    [sales],
  );
  const pos = (deg: number, r = 84) => ({ x: 100 + r * Math.cos((deg * Math.PI) / 180), y: 100 + r * Math.sin((deg * Math.PI) / 180) });
  const done = phase >= 5;

  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[184px]">
      {/* Scan: a hairline with a faint trail, turning only while the AI works. */}
      <div className={cn("absolute inset-[6%] overflow-hidden rounded-full transition-opacity duration-700", done ? "opacity-0" : "opacity-100")}>
        <div className="ps-radar-sweep absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,color-mix(in_oklab,var(--gold)_22%,transparent),transparent_22%)]">
          <span className="absolute left-1/2 top-0 h-1/2 w-px -translate-x-1/2 bg-gold/70" />
        </div>
      </div>

      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full">
        {[90, 60, 30].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" className="stroke-line" strokeWidth="1" />
        ))}
        {SOURCES.map((src, i) => {
          const e = pos(src.a);
          return (
            <line
              key={src.label}
              x1="100"
              y1="100"
              x2={e.x}
              y2={e.y}
              pathLength={1}
              strokeDasharray="1"
              strokeLinecap="round"
              strokeWidth={1.5}
              className={cn("transition-[stroke-dashoffset,stroke] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]", phase >= 3 ? "stroke-gold" : "stroke-rule")}
              style={{ strokeDashoffset: phase >= 1 ? 0 : 1, transitionDelay: `${phase >= 3 ? i * 120 : 300 + i * 450}ms` }}
            />
          );
        })}
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r="2.4"
            className="fill-gold transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ opacity: phase >= 2 ? 1 : 0, scale: phase >= 2 ? "1" : "0.4", transformOrigin: `${d.x}px ${d.y}px`, transitionDelay: `${200 + i * 110}ms` }}
          />
        ))}
      </svg>

      {/* Sources sit on the outer ring and arrive one by one; they turn gold once cross-checked. */}
      {SOURCES.map((src, i) => {
        const e = pos(src.a);
        const Icon = src.icon;
        return (
          <span
            key={src.label}
            className={cn(
              "absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-white transition-[opacity,scale,filter,border-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
              phase >= 3 ? "border-gold text-gold-text" : "border-line text-ink",
              phase >= 1 ? "scale-100 opacity-100 blur-0" : "scale-90 opacity-0 blur-[3px]",
            )}
            style={{ left: `${e.x / 2}%`, top: `${e.y / 2}%`, transitionDelay: `${phase >= 3 ? i * 120 : 300 + i * 450}ms` }}
          >
            <Icon className="size-3.5" />
          </span>
        );
      })}

      {/* Your property in the middle; it gets the tick when the report is written. */}
      <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-white">
        <House className="size-[18px]" />
        <span
          className={cn(
            "absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border-2 border-white bg-gold text-white transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
            done ? "scale-100 opacity-100" : "scale-75 opacity-0",
          )}
        >
          <Check className="size-3" strokeWidth={3.5} />
        </span>
      </span>
    </div>
  );
}

/* ---------- The report ---------- */

type Stat = { label: string; value: string; change: string };
type Insight = { title: string; text: string; topic?: string; source: { kind: string; name: string } };

/* ---------- The report: styled after the Propsights quarterly booklet (documents/predic report ui) ---------- */

/** Booklet-style source tags: government in ink, data providers in gold, news and the web outlined. */
const TAG = {
  Government: { label: "Government", cls: "bg-ink text-white" },
  Provider: { label: "Data provider", cls: "bg-gold text-ink" },
  News: { label: "News", cls: "border border-ink/60 text-ink" },
} as const;
function SourceTag({ kind, onDark = false }: { kind: keyof typeof TAG; onDark?: boolean }) {
  const t = TAG[kind];
  // On the ink block, outlined and ink tags switch to white so they stay visible.
  const cls = onDark && kind !== "Provider" ? (kind === "News" ? "border border-white/60 text-white" : "bg-white text-ink") : t.cls;
  return <span className={cn("inline-block shrink-0 px-1.5 py-0.5 text-[11px] font-bold uppercase leading-none tracking-[0.06em]", cls)}>{t.label}</span>;
}

/** Everything the report was checked against, each with its kind of source. */
const CHECKED: { label: string; kind: keyof typeof TAG }[] = [
  { label: "Government records", kind: "Government" },
  { label: "Market data", kind: "Provider" },
  { label: "Local news", kind: "News" },
  { label: "Planning notices", kind: "Government" },
  { label: "Weather and environment", kind: "Provider" },
  { label: "Flood and bushfire maps", kind: "Government" },
];

/** The booklet chevron (house mark), ink with a gold triangle. */
function Chevron({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 820 820" className={className}>
      <polygon points="0,420 410,40 820,420 820,560 410,180 0,560" fill="#1B1F26" />
      <polygon points="250,600 410,450 570,600" fill="#EE9F3A" />
    </svg>
  );
}

function Report({
  s,
  onClose,
  suburb,
  home,
  focus,
  role,
  stats,
  insights,
  sales,
  onAgain,
}: {
  s: AppState;
  onClose: () => void;
  suburb: string;
  home: string;
  focus: string[];
  role?: string;
  stats: Stat[];
  insights: Insight[];
  sales: number;
  onAgain: () => void;
}) {
  let i = 0;
  const d = () => ({ "--i": i++ } as React.CSSProperties);
  const [price, ...rest] = stats;
  const topicName = (id?: string) => topics.find((t) => t.id === id)?.short ?? "Your area";
  const asRole = role ? `${/^[aeiou]/i.test(role) ? "An" : "A"} ${role.toLowerCase()}` : "";
  const f = personalFigures(s, price?.value ?? "", rest[0]?.value ?? "");
  const name = tidy(firstName(s));
  const photo = s.photos.find((x) => x.src)?.src ?? null;
  const nameSize = suburb.length <= 9 ? "text-6xl sm:text-7xl" : suburb.length <= 14 ? "text-5xl sm:text-6xl" : "text-4xl sm:text-5xl";

  return (
    <article className="ps-report-in overflow-hidden rounded-[var(--radius)] bg-[#FBFAF7] shadow-[0_0_0_1px_var(--line)] [-webkit-print-color-adjust:exact] [print-color-adjust:exact]">
      {/* Cover: the suburb, big, like the booklet. */}
      <header className="relative overflow-hidden bg-[#ECE9E4] px-6 pb-7 pt-5 sm:px-8">
        <Chevron className="pointer-events-none absolute -bottom-12 -right-6 w-28 sm:w-36" />
        {/* Their own photo on the cover (owner: personal = wow). */}
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="Your home" className="ps-ai-in absolute right-8 top-16 hidden h-44 w-36 border-b-4 border-gold object-cover sm:block lg:h-52 lg:w-44" />
        ) : null}
        <div className="relative flex items-center justify-between gap-3" style={d()}>
          <p className="ps-ai-in flex items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 bg-gold px-2 py-0.5 text-ink">
              <Sparkles aria-hidden="true" className="size-3.5" /> Made for you
            </span>
            <span className="text-muted">by Propsights AI</span>
          </p>
          <button type="button" className={cn(btnOutline("sm"), "shrink-0 bg-white/70 print:hidden")} onClick={onAgain}>
            <RotateCcw aria-hidden="true" className="size-4" />
            Run again
          </button>
        </div>

        <div className="ps-ai-in relative" style={d()}>
          <p className="mt-6 text-sm font-semibold text-gold-text">
            {name !== "there" ? `Prepared for ${name}` : "Your suburb this quarter"}
          </p>
          <h2 className={cn("mt-1 font-sans font-black leading-[0.95] tracking-[-0.04em] text-ink", nameSize)}>{suburb}</h2>
          <p className="mt-2 text-sm font-semibold text-ink">
            {s.property?.street ? `${tidy(s.property.street)} · ` : ""}
            {home}
            {asRole ? ` · ${asRole}` : ""}
          </p>
          <span aria-hidden="true" className="mt-4 block h-1.5 w-14 bg-gold" />
        </div>

        <div className="ps-ai-in relative mt-4 flex flex-wrap items-end justify-between gap-5" style={d()}>
          <p className="max-w-[22rem] font-display text-xl leading-snug text-ink sm:text-2xl">
            {insights[0]?.title ?? `Your ${suburb} report`}
          </p>
          {price ? (
            <div className={cn("bg-gold px-4 py-3 text-ink", photo ? "sm:mr-48 lg:mr-56" : "sm:mr-32")}>
              <p className="text-2xl font-black tabular-nums tracking-tight sm:text-3xl">
                <CountUp value={price.value} />
              </p>
              <p className="text-[13px] font-semibold">{price.label}</p>
            </div>
          ) : null}
        </div>
      </header>

      <div className="space-y-8 px-6 py-7 sm:px-8">
        <PersonalSummary s={s} f={f} suburb={suburb} home={home} d={d} />

        {/* At a glance */}
        <section>
          <p className="ps-ai-in text-sm font-semibold text-gold-text" style={d()}>
            This quarter at a glance
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {rest.map((st) => (
              <div key={st.label} className="ps-ai-in border-l-4 border-gold bg-[#F6F4F0] px-4 py-3" style={d()}>
                <dt className="text-[13px] font-semibold text-muted">{st.label}</dt>
                <dd className="mt-1 text-2xl font-black tabular-nums tracking-tight text-ink">
                  <CountUp value={st.value} />
                </dd>
                <dd className="text-sm text-body">{st.change}</dd>
              </div>
            ))}
          </dl>
          <p className="ps-ai-in mt-2 text-sm text-body" style={d()}>
            Written on {listText(focus)}, the topics you chose.
          </p>
        </section>

        <YouVsSuburb f={f} suburb={suburb} d={d} />

        {/* The important numbers, charted (demo data). */}
        <section className="ps-ai-in" style={d()}>
          <p className="text-sm font-semibold text-gold-text">The trend</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {price ? <PriceBars value={price.value} /> : null}
            {rest[0] ? <RentLine value={rest[0].value} /> : null}
            <GrowthCompare suburb={suburb} />
          </div>
        </section>

        {/* What it could mean: numbered cards on ink, like the booklet's outlook page. */}
        {insights.length ? (
          <section className="ps-ai-in -mx-6 bg-ink px-6 py-7 text-white sm:-mx-8 sm:px-8" style={d()}>
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gold">
              What it could mean for you
              <span className="bg-gold px-1.5 py-0.5 text-xs font-semibold text-ink">AI interpretation · not advice</span>
            </p>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {insights.map((x, k) => (
                <li key={x.title} className={cn("border-l-4 border-gold bg-white/[0.06] px-4 py-4", insights.length === 3 && k === 0 && "sm:col-span-2")}>
                  <p className="flex items-center justify-between gap-3">
                    <span className="text-3xl font-black tabular-nums leading-none text-gold">{String(k + 1).padStart(2, "0")}</span>
                    <span className="text-[13px] font-semibold text-white/80">{topicName(x.topic)}</span>
                  </p>
                  <h3 className="mt-3 font-sans text-base font-bold tracking-normal text-white">{x.title}</h3>
                  <p className="mt-1 text-base leading-relaxed text-white/90">{x.text}</p>
                  <p className="mt-3 flex items-center gap-2 text-sm text-white/80">
                    <SourceTag onDark kind={(x.source.kind in TAG ? x.source.kind : "News") as keyof typeof TAG} />
                    <span>{x.source.name}</span>
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <BuiltFromYou s={s} d={d} />
        <NextMoves s={s} f={f} d={d} />

        {/* What the evidence says: every source, tagged by kind, ticked. */}
        <section className="ps-ai-in bg-[#E2DDD5] px-5 py-5" style={d()}>
          <h3 className="flex items-center gap-2 font-sans text-base font-bold tracking-normal text-ink">
            <ShieldCheck aria-hidden="true" className="size-4 text-gold-text" />
            Checked against {CHECKED.length + 1} trusted sources
          </h3>
          <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
            {[...CHECKED, { label: `${sales} nearby sales`, kind: "Provider" as const }].map((c) => (
              <li key={c.label} className="flex items-center gap-2.5 border-t border-ink/10 py-2 text-sm text-ink">
                <SourceTag kind={c.kind} />
                <span className="min-w-0 flex-1 leading-snug">{c.label}</span>
                <Check aria-hidden="true" className="size-4 shrink-0 text-gold-text" strokeWidth={3} />
              </li>
            ))}
          </ul>
        </section>

        <ReportEnding s={s} onClose={onClose} d={d} />
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-line px-6 py-3 text-sm text-muted sm:px-8">
        <span>Propsights · Your area report</span>
        <span>Demo figures. Not financial advice.</span>
      </footer>
    </article>
  );
}

/* ---------- Charts (demo data, derived from this quarter's figures) ---------- */

const QUARTERS = ["Dec 25", "Mar 26", "Jun 26", "Sep 26", "Dec 26"];
const numOf = (v: string) => parseFloat(v.replace(/[^\d.]/g, "")) || 0;
const money = (n: number) => (n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + Math.round(n).toLocaleString("en-AU"));

/** A small card around one chart: kicker, the chart, a "Demo data" note, and a table for screen readers. */
function ChartCard({ kicker, title, rows, children, className }: { kicker: string; title: string; rows: [string, string][]; children: React.ReactNode; className?: string }) {
  return (
    <figure className={cn("bg-[#F6F4F0] px-4 pb-3 pt-4", className)}>
      <p className="text-[13px] font-semibold text-gold-text">{kicker}</p>
      <figcaption className="mt-0.5 font-sans text-sm font-bold text-ink">{title}</figcaption>
      <div className="mt-3">{children}</div>
      <p className="mt-2 text-xs text-muted">Demo data</p>
      <table className="sr-only">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Quarterly bars: past quarters in ink, this quarter in gold with its value. Hover shows each value. */
function PriceBars({ value }: { value: string }) {
  const now = numOf(value);
  const data = [0.958, 0.967, 0.978, 0.99, 1].map((m) => now * m);
  const [hover, setHover] = useState<number | null>(null);
  const W = 260, H = 120, top = 18, base = H - 18, min = Math.min(...data) * 0.96, max = Math.max(...data);
  const bw = 30, gap = (W - bw * data.length) / (data.length - 1);
  const y = (v: number) => base - ((v - min) / (max - min)) * (base - top);
  const shown = hover ?? data.length - 1;
  return (
    <ChartCard kicker="Median house price" title="Up 4.2% in a year" rows={QUARTERS.map((q, k) => [q, money(data[k])])}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={`Median house price rose from ${money(data[0])} to ${money(now)} over five quarters`} onMouseLeave={() => setHover(null)}>
        <line x1="0" x2={W} y1={base} y2={base} stroke="var(--line)" />
        {data.map((v, k) => {
          const x = k * (bw + gap), h = base - y(v), last = k === data.length - 1;
          return (
            <g key={k} onMouseEnter={() => setHover(k)}>
              <rect x={x - gap / 2} y={0} width={bw + gap} height={H} fill="transparent" />
              <path
                className="ps-bar-grow"
                style={{ "--i": k } as React.CSSProperties}
                d={`M${x},${base} v${-(h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${h - 4} z`}
                fill={last ? "var(--gold)" : "var(--ink)"}
                opacity={hover === null || hover === k ? 1 : 0.45}
              />
              <text x={x + bw / 2} y={H - 4} textAnchor="middle" className="fill-[var(--muted)] text-[11px]">{QUARTERS[k]}</text>
            </g>
          );
        })}
        <text x={shown * (bw + gap) + bw / 2} y={y(data[shown]) - 5} textAnchor="middle" className="fill-[var(--ink)] text-[12px] font-bold">{money(data[shown])}</text>
      </svg>
    </ChartCard>
  );
}

/** Weekly rent as a line that draws itself, with a dot and value on the latest quarter. Hover shows each value. */
function RentLine({ value }: { value: string }) {
  const now = numOf(value);
  const data = [0.97, 0.976, 0.985, 0.993, 1].map((m) => now * m);
  const [hover, setHover] = useState<number | null>(null);
  const W = 260, H = 120, top = 18, base = H - 18, padX = 12, min = Math.min(...data) * 0.995, max = Math.max(...data) * 1.002;
  const x = (k: number) => padX + (k * (W - 2 * padX)) / (data.length - 1);
  const y = (v: number) => base - ((v - min) / (max - min)) * (base - top);
  const pts = data.map((v, k) => `${x(k)},${y(v)}`).join(" ");
  const shown = hover ?? data.length - 1;
  return (
    <ChartCard kicker="Median weekly rent" title="Still rising" rows={QUARTERS.map((q, k) => [q, `${money(data[k])}/wk`])}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={`Weekly rent rose from ${money(data[0])} to ${money(now)} over five quarters`} onMouseLeave={() => setHover(null)}>
        <line x1="0" x2={W} y1={base} y2={base} stroke="var(--line)" />
        <polygon points={`${x(0)},${base} ${pts} ${x(data.length - 1)},${base}`} fill="var(--gold)" opacity="0.12" />
        <polyline className="ps-line-draw" pathLength={1} points={pts} fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null ? <line x1={x(hover)} x2={x(hover)} y1={top - 6} y2={base} stroke="var(--ink)" strokeOpacity="0.25" /> : null}
        <circle cx={x(shown)} cy={y(data[shown])} r="4.5" fill="var(--gold)" stroke="#F6F4F0" strokeWidth="2" />
        <text x={x(shown)} y={y(data[shown]) - 9} textAnchor={shown === data.length - 1 ? "end" : "middle"} className="fill-[var(--ink)] text-[12px] font-bold">{money(data[shown])}/wk</text>
        {data.map((_, k) => (
          <g key={k} onMouseEnter={() => setHover(k)}>
            <rect x={x(k) - (W - 2 * padX) / 8} y={0} width={(W - 2 * padX) / 4} height={H} fill="transparent" />
            <text x={x(k)} y={H - 4} textAnchor="middle" className="fill-[var(--muted)] text-[11px]">{QUARTERS[k]}</text>
          </g>
        ))}
      </svg>
    </ChartCard>
  );
}

/** 12-month price growth: your suburb (gold) against the region and the country (grey), each labelled. */
function GrowthCompare({ suburb }: { suburb: string }) {
  const rows: [string, number, boolean][] = [
    [suburb, 4.2, true],
    ["Wider region", 2.1, false],
    ["Whole country", 1.4, false],
  ];
  const max = 5;
  return (
    <ChartCard kicker="12-month price growth" title={`${suburb} is beating the region`} rows={rows.map(([k, v]) => [k, `+${v}%`])} className="sm:col-span-2">
      <ul className="space-y-2.5" aria-hidden="true">
        {rows.map(([label, v, mine], k) => (
          <li key={label} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-xs">
            <span className={cn("truncate", mine ? "font-bold text-ink" : "text-muted")}>{label}</span>
            <span className="h-3 overflow-hidden rounded-r-[4px]">
              <span className="ps-bar-grow-x block h-full rounded-r-[4px]" style={{ width: `${(v / max) * 100}%`, background: mine ? "var(--gold)" : "#B9B2A6", "--i": k } as React.CSSProperties} />
            </span>
            <span className={cn("text-right tabular-nums", mine ? "font-bold text-ink" : "text-muted")}>+{v}%</span>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}

/** Counts a figure like "$3,450,000", "1.6%" or "31" up from zero, keeping its prefix, commas and suffix. */
function CountUp({ value }: { value: string }) {
  const m = value.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
  const target = m ? parseFloat(m[2].replace(/,/g, "")) : 0;
  const decimals = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const [n, setN] = useState(() => (reduceMotion() || !m ? target : 0));

  useEffect(() => {
    if (!m || reduceMotion()) return;
    let raf = 0;
    const start = performance.now() + 250;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1200));
      setN(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (!m) return <>{value}</>;
  const shown = n.toLocaleString("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <>
      {m[1]}
      {shown}
      {m[3]}
    </>
  );
}

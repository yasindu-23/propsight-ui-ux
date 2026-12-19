"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { Logo } from "@/components/logo";
import { update, useApp } from "@/lib/app-store";
import { arrowBack, arrowNudge, btnGhost, btnGold, btnOutlineIcon, cn } from "@/lib/ui";
import { CenterSkeleton } from "./skeletons";

/**
 * Welcome: same place in the path as staging's 3-slide carousel, rewritten as a simple hook.
 * Owner feedback (18 Dec 2026): "too much text. The idea must land at a glance: big words, vector images."
 * Rule: one big headline (max ~6 words), one short line (max ~10 words), one large illustration. Nothing else.
 * Order: why AI (the hook), area intelligence (the most valuable feature), then Record and Remind.
 * Taglines match the homepage's three main features (content/site.ts mainFeatures) so the promise repeats.
 */
type Slide = { id: string; kicker: string; title: string; accent: string; text: string; art: IllustrationName };

const slides: Slide[] = [
  {
    id: "why",
    kicker: "Why Propsights",
    title: "Owning property is work.",
    accent: "Let AI handle it.",
    text: "Value news, tax reports and maintenance, handled by one AI assistant.",
    art: "why-handled",
  },
  {
    id: "area",
    kicker: "Area intelligence",
    title: "What moves your property's value,",
    accent: "brought to you.",
    text: "Price changes, new roads and local projects, sent to you with sources.",
    art: "value-news",
  },
  {
    id: "record",
    kicker: "Record",
    title: "All your tax reports,",
    accent: "in one place.",
    text: "Receipts and bills sorted as they come in, ready for your accountant.",
    art: "tax-reports",
  },
  {
    id: "remind",
    kicker: "Remind",
    title: "Maintenance",
    accent: "you won't forget.",
    text: "We remind you before each check or repair is due, so small jobs stay small.",
    art: "maintenance-reminder",
  },
];

const SWIPE_DISTANCE = 0.18; // share of the stage width
const SWIPE_VELOCITY = 0.11; // px per ms: a quick flick is enough

const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function Welcome() {
  const s = useApp();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [instant, setInstant] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; dx: number; active: boolean; id: number } | null>(null);

  const go = useCallback((to: number) => {
    setInstant(false);
    setI(Math.max(0, Math.min(slides.length - 1, to)));
  }, []);

  useEffect(() => {
    if (s && !s.session) router.replace("/login");
  }, [s, router]);

  useEffect(() => {
    // Keyboard navigation is instant: people using keys want speed, not a show.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const step = e.key === "ArrowRight" ? 1 : -1;
      setInstant(true);
      setI((x) => Math.max(0, Math.min(slides.length - 1, x + step)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!s || !s.session) return <CenterSkeleton />;

  const finish = () => {
    update({ welcomeSeen: true });
    router.push(s.setupDone ? "/dashboard" : `/onboarding/${s.step}`);
  };
  const last = i === slides.length - 1;

  // Swipe: the slide follows the finger 1:1, rubber-bands at the ends, and a quick flick counts.
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, active: false, id: e.pointerId };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = trackRef.current;
    if (!d || !el || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.active) {
      // Commit to a sideways swipe only when the gesture is clearly horizontal.
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      d.active = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      el.classList.remove("is-settling");
    }
    const width = el.offsetWidth || 1;
    const atEdge = (i === 0 && dx > 0) || (last && dx < 0);
    d.dx = dx;
    el.style.transform = `translate3d(${atEdge ? rubberband(dx, width) : dx}px,0,0)`;
  };
  const onPointerUp = () => {
    const d = drag.current;
    const el = trackRef.current;
    drag.current = null;
    if (!d || !el || !d.active) return;
    const width = el.offsetWidth || 1;
    const velocity = Math.abs(d.dx) / Math.max(1, performance.now() - d.t);
    const far = Math.abs(d.dx) > width * SWIPE_DISTANCE;
    const flick = velocity > SWIPE_VELOCITY && Math.abs(d.dx) > 20;
    el.classList.add("is-settling");
    el.style.transform = "";
    if (far || flick) go(d.dx < 0 ? i + 1 : i - 1);
  };

  // Progress segments. Phones: under the header, like stories. Larger screens: bottom-left of the footer.
  const progress = (
    <div className="flex items-center gap-1.5">
      {slides.map((sl, k) => (
        <button
          key={sl.id}
          type="button"
          aria-label={`Go to slide ${k + 1}: ${sl.kicker}`}
          aria-current={k === i ? "step" : undefined}
          onClick={() => go(k)}
          className="flex h-8 flex-1 items-center px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold md:h-11 md:flex-none"
        >
          <span className="block h-1.5 w-full overflow-hidden rounded-full bg-paper md:w-9">
            <span
              className={cn("ps-seg-fill block h-full rounded-full", k === i ? "bg-gold" : "bg-ink")}
              style={{ transform: `scaleX(${k <= i ? 1 : 0})` }}
            />
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Logo href="/" size="sm" />
        <button type="button" className={btnGhost("sm")} onClick={finish}>
          Skip intro
        </button>
      </header>

      <div className="px-5 md:hidden">{progress}</div>

      <h1 className="sr-only">Welcome to Propsights</h1>
      <p className="sr-only" aria-live="polite">
        Slide {i + 1} of {slides.length}: {slides[i].kicker}
      </p>

      <main
        id="main"
        className="ps-stage mx-auto w-full max-w-[1200px] flex-1 select-none overflow-hidden px-5 py-4 sm:px-8 md:py-6"
        data-instant={instant}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div ref={trackRef} className="ps-track h-full">
          {slides.map((sl, k) => {
            const state = k === i ? "current" : k < i ? "before" : "after";
            return (
              <section
                key={sl.id}
                data-state={state}
                aria-hidden={state !== "current"}
                inert={state !== "current"}
                aria-roledescription="slide"
                aria-label={`${k + 1} of ${slides.length}: ${sl.kicker}`}
                className="ps-slide grid content-start items-center gap-6 md:content-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-16"
              >
                {/* Picture first on phones: the idea lands before any reading. */}
                <div className="ps-rise flex items-center justify-center rounded-[1.5rem] bg-card p-6 md:order-2 md:p-12" style={rise(0)}>
                  <Illustration
                    name={sl.art}
                    preload={k < 2}
                    className="h-[30vh] max-h-72 w-auto md:h-[46vh] md:max-h-[420px]"
                    sizes="(min-width: 768px) 520px, 90vw"
                  />
                </div>
                <div className="text-center md:order-1 md:text-left">
                  <p className="ps-rise text-sm font-semibold text-gold-text sm:text-base" style={rise(1)}>
                    {sl.kicker}
                  </p>
                  <h2 className="ps-rise mt-2 text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[1.05]" style={rise(2)}>
                    {sl.title} <span className="block text-gold-text">{sl.accent}</span>
                  </h2>
                  <p className="ps-rise mx-auto mt-4 max-w-md text-lg text-body sm:text-xl md:mx-0" style={rise(3)}>
                    {sl.text}
                  </p>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <footer className="sticky bottom-0 z-10 border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1200px] items-center gap-2 px-5 py-3.5 sm:px-8 md:h-20 md:justify-between md:gap-4 md:py-0">
          <div className="hidden md:block">{progress}</div>
          {/* Phones: Back + a full-width main button in the thumb zone. */}
          <div className="flex flex-1 items-center gap-2 md:flex-none">
            {i > 0 ? (
              <button
                type="button"
                className={btnOutlineIcon}
                aria-label="Previous slide"
                onClick={() => go(i - 1)}
              >
                <ArrowLeft aria-hidden="true" className={cn(arrowBack, "size-4")} />
              </button>
            ) : null}
            <button
              type="button"
              className={cn(btnGold("lg"), "flex-1 whitespace-nowrap md:h-11 md:flex-none md:px-5 md:text-[15px]")}
              onClick={last ? finish : () => go(i + 1)}
            >
              {last ? "Set up my account" : "Next"}
              <ArrowRight aria-hidden="true" className={cn(arrowNudge, "size-4")} />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** Apple-style rubber band: the further past the edge, the less it follows. */
function rubberband(overshoot: number, dimension: number, c = 0.55) {
  return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
}

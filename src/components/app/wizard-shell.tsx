"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { Spinner } from "@/components/forms/field";
import { partOf, steps, TOTAL_STEPS } from "@/content/onboarding";
import { getState, update, useApp, type AppState } from "@/lib/app-store";
import { btnGhost, btnGold, btnOutline, cn, focusRing } from "@/lib/ui";

import { WizardSkeleton } from "./skeletons";

/** Moves through the wizard. While editing after setup, every save returns to the dashboard. */
export function useWizard(n: number) {
  const router = useRouter();
  const editing = getState().setupDone;

  /** Filled: the step gets a green tick. skip(): left for later, colour only, no tick. */
  function next() {
    go({ filled: true });
  }
  function skip() {
    go({ filled: false });
  }

  function go({ filled }: { filled: boolean }) {
    update((s) => ({
      completed: filled
        ? s.completed.includes(n) ? s.completed : [...s.completed, n]
        : s.completed.filter((x) => x !== n),
      skipped: filled
        ? s.skipped.filter((x) => x !== n)
        : s.skipped.includes(n) ? s.skipped : [...s.skipped, n],
      step: Math.min(TOTAL_STEPS, Math.max(s.step, n + 1)),
      ...(n === TOTAL_STEPS ? { setupDone: true } : {}),
    }));
    if (editing) router.push("/dashboard");
    else
      router.push(
        n === TOTAL_STEPS ? "/onboarding/done" : `/onboarding/${n + 1}`,
      );
  }

  const back = () => router.push(n > 1 ? `/onboarding/${n - 1}` : "/welcome");
  return { next, skip, back, editing };
}

/** Loads state, checks the session and the step, then renders the step. */
export function StepGate({
  n,
  children,
}: {
  n: number;
  children: (s: AppState) => React.ReactNode;
}) {
  const s = useApp();
  const router = useRouter();
  const blocked = s && (!s.session || (!s.setupDone && n > s.step));

  useEffect(() => {
    if (!s) return;
    if (!s.session) router.replace("/login");
    else if (!s.setupDone && n > s.step)
      router.replace(`/onboarding/${s.step}`);
  }, [s, n, router]);

  if (!s || blocked) return <WizardSkeleton />;
  return <>{children(s)}</>;
}

/** The last step shown, so the next one slides in from the side the user is heading to. */
let lastStep = 0;

const HINT_KEY = "propsights-demo:scroll-hint-seen";

export function WizardShell({
  n,
  children,
  onContinue,
  continueLabel,
  busy,
  error,
  onSkip,
}: {
  n: number;
  children: React.ReactNode;
  onContinue: () => void;
  continueLabel?: string;
  busy?: boolean;
  error?: string;
  /** Optional steps only. */
  onSkip?: () => void;
}) {
  const router = useRouter();
  const { back, skip, editing } = useWizard(n);
  const step = steps[n - 1];
  const scrollRef = useRef<HTMLDivElement>(null);

  // When a step fails validation, move focus to the first field that needs fixing.
  useEffect(() => {
    if (!error) return;
    document
      .querySelector<HTMLElement>("main form [aria-invalid=true]")
      ?.focus();
  }, [error]);

  // Every step opens at the top (staging kept the last step's scroll position).
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [n]);

  // "More below" hint: shown only the first time a step can scroll (owner: once is enough).
  // As soon as the user scrolls or taps it, it is remembered and never shown again.
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const seen = () => {
      try {
        return localStorage.getItem(HINT_KEY) === "1";
      } catch {
        return false;
      }
    };
    if (seen()) return;
    const check = () => {
      if (el.scrollTop > 16) {
        try {
          localStorage.setItem(HINT_KEY, "1");
        } catch {}
        setMore(false);
        return;
      }
      setMore(!seen() && el.scrollHeight - el.clientHeight > 24);
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", check);
      ro.disconnect();
    };
  }, [n]);

  // Forward = arrives from the right, back = from the left (directional motion matches position).
  const [slideFrom] = useState(() => (n < lastStep ? "-28px" : "28px"));
  useEffect(() => {
    lastStep = n;
  }, [n]);
  const slideStyle = { "--step-from": slideFrom } as React.CSSProperties;

  const label =
    continueLabel ??
    (editing
      ? "Save changes"
      : n === TOTAL_STEPS
        ? "Finish setup"
        : "Continue");

  return (
    // The header with the steps lives in OnboardingFrame (the layout), so it stays put between steps.
    // Only this part, the title and the answers, changes and slides in.
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <div className="px-5 pt-4 sm:px-8 sm:pt-5">
          <div
            className="ps-step-in mx-auto w-full max-w-[680px]"
            style={slideStyle}
          >
            {step.cheer && !editing ? (
              // A small cheer each step keeps the form from feeling like paperwork (goal-gradient).
              <p className="mb-2.5 inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-peach px-3 py-1 text-sm font-semibold text-gold-text">
                <Sparkles aria-hidden="true" className="size-3.5" />
                {step.cheer}
              </p>
            ) : null}
            <h1 className="text-[clamp(1.5rem,3vw,2rem)] leading-tight">
              {step.title}
            </h1>
            {step.help ? (
              <p className="mt-1.5 max-w-xl text-[15px] text-muted sm:text-base">
                {step.help}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <main id="main" className="flex min-h-0 flex-1 flex-col">
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) onContinue();
          }}
        >
          {/* The only scroll area. No fade mask: the owner wants content to stay crisp right to the edges. */}
          <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8"
          >
            <div className="mx-auto w-full max-w-[680px] pb-4 pt-4">
              <div
                className="ps-step-in [animation-delay:60ms]"
                style={slideStyle}
              >
                {children}
              </div>
            </div>
          </div>
          {/* Owner: tell people they can scroll, in the theme gold. Tapping it scrolls down a screen. */}
          <button
            type="button"
            tabIndex={more ? 0 : -1}
            aria-hidden={!more}
            onClick={() => {
              const el = scrollRef.current;
              el?.scrollBy({ top: el.clientHeight * 0.7, behavior: "smooth" });
            }}
            className={cn(
              "absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-gold py-1.5 pl-3.5 pr-3 text-sm font-semibold text-ink transition-[opacity,translate] duration-300",
              more ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0",
            )}
          >
            More below
            <ChevronDown aria-hidden="true" className="ps-nudge size-4" strokeWidth={2.5} />
          </button>
          </div>

          {/* No separate bar (owner): Back sits bottom-left, Continue bottom-right, on the page itself. */}
          <div className="shrink-0 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
            <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8">
              <p
                role="alert"
                className="mb-2 text-right text-sm font-medium text-danger empty:hidden"
              >
                {error ?? ""}
              </p>
              <div className="flex items-center justify-between gap-2">
                {editing ? (
                  <button
                    type="button"
                    className={btnOutline("md")}
                    onClick={() => router.push("/dashboard")}
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    className={btnOutline("md")}
                    onClick={back}
                  >
                    <ArrowLeft
                      aria-hidden="true"
                      className="ps-arrow ps-arrow-back size-4"
                    />
                    Back
                  </button>
                )}
                <div className="flex items-center gap-1 sm:gap-2">
                  {!step.required && !editing && !busy ? (
                    <button
                      type="button"
                      className={cn(btnGhost("md"), "px-3 text-muted sm:px-5")}
                      onClick={() => {
                        onSkip?.();
                        skip();
                      }}
                    >
                      <span>
                        Add later
                      </span>
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    disabled={busy}
                    className={cn(btnGold("md"), "px-6 sm:px-7")}
                  >
                    {busy ? <Spinner /> : null}
                    {label}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

/** Only the current part's steps (5, then 4) in one row at the top, numbered within the part. */
function StepBar({ n, s }: { n: number; s: AppState | null }) {
  const part = partOf(n);
  const inPart = steps.filter((st) => st.n >= part.from && st.n <= part.to);
  // The step the user was on before this render: when it has just been passed, its tick pops in green.
  const [shown, setShown] = useState(n);
  const [leaving, setLeaving] = useState(n);
  if (shown !== n) {
    setLeaving(shown);
    setShown(n);
  }
  return (
    <nav aria-label="Setup steps" className="min-w-0 max-w-[560px] flex-1">
      {/* key: the row re-enters when the user moves into part 2. */}
      <ol key={part.n} className="ps-step-in flex items-start">
        {inPart.map((st, i) => {
          const current = st.n === n;
          // A filled step always shows a green tick, even when the user goes back to it (owner).
          // The step you are on still gets the soft ring, so you can tell where you are.
          const done = !!s?.completed.includes(st.n);
          const skipped = !done && !!s?.skipped.includes(st.n);
          const reachable = !!s && !current && (s.setupDone || st.n <= s.step);
          const reached = st.n <= n || done;
          const justDone = done && !current && st.n === leaving && leaving < n;
          const dot = (
            <span
              className={cn(
                "relative z-10 flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-[background-color,color,box-shadow] duration-500 ease-[var(--ease-out)] sm:size-8",
                done
                  ? // Owner: tick OR fill, not both. A filled step is a white circle with an orange outline and an orange tick.
                    cn("border-2 border-gold bg-white text-gold-text", current && "ring-4 ring-gold/25")
                  : current
                    ? "bg-gold text-ink ring-4 ring-gold/25"
                    : skipped
                      ? "bg-peach text-gold-text"
                      : "border border-line bg-white text-muted",
                justDone && "ps-done-pop",
              )}
            >
              {done ? (
                <Check
                  aria-hidden="true"
                  className={cn("size-3.5", justDone && "ps-tick-in")}
                  strokeWidth={3}
                />
              ) : (
                st.n - part.from + 1
              )}
            </span>
          );
          const label = (
            <>
              <span
                className={cn(
                  "mt-1.5 hidden whitespace-nowrap text-center text-xs leading-tight md:block",
                  current
                    ? "font-semibold text-ink"
                    : done
                      ? "text-body"
                      : "text-muted",
                )}
              >
                {st.short}
              </span>
              <span className="sr-only">{done ? " (done)" : skipped ? " (skipped)" : ""}</span>
            </>
          );
          return (
            <li
              key={st.n}
              className="relative flex flex-1 justify-center"
              aria-current={current ? "step" : undefined}
            >
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute right-1/2 top-3.5 h-0.5 w-full -translate-y-1/2 bg-line sm:top-4"
                >
                  <span
                    className={cn(
                      "block h-full origin-left transition-[transform,background-color] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none",
                      "bg-gold",
                    )}
                    style={{ transform: `scaleX(${reached ? 1 : 0})` }}
                  />
                </span>
              ) : null}
              {reachable ? (
                <Link
                  href={`/onboarding/${st.n}`}
                  className={cn(
                    "relative flex flex-col items-center rounded-[var(--radius)] hover:opacity-80",
                    focusRing,
                  )}
                >
                  {dot}
                  {label}
                </Link>
              ) : (
                <div className="relative flex flex-col items-center">
                  {dot}
                  {label}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Wraps every /onboarding/[step] page (from the layout), so the logo, the step row and
 * Finish later stay mounted while the user moves between steps. Only the page below swaps;
 * the step row animates its own change (the passed step turns green, the line fills).
 */
export function OnboardingFrame({ children }: { children: React.ReactNode }) {
  const s = useApp();
  const n = Number(usePathname().split("/").pop());
  if (!Number.isInteger(n) || n < 1 || n > TOTAL_STEPS) return <>{children}</>;
  const editing = !!s?.setupDone;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      {/* One row at the very top (owner): logo left, the steps in the middle, Finish later right. */}
      <header className="shrink-0 border-b border-line bg-white">
        <div className="mx-auto flex min-h-16 max-w-[1200px] items-center justify-between gap-3 px-5 py-2.5 sm:gap-6 sm:px-8">
          <Logo href="/dashboard" size="sm" markOnPhone />
          <StepBar n={n} s={s} />
          <Link href="/dashboard" className={cn(btnOutline("sm"), "shrink-0")}>
            {editing ? "Back to dashboard" : "Finish later"}
          </Link>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, RotateCcw } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { firstName, type AppState } from "@/lib/app-store";
import { makeTurn, promptsFor, reduceMotion, tokens, useStreamedAnswer, type Msg } from "@/lib/assistant";
import { btnGold, btnOutline, cn, focusRing, textarea } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { tidy } from "../steps/report-personal";
import { PageSkeleton } from "../skeletons";

export function AssistantPage() {
  return (
    <AppShell title="AI Workspace" fill skeleton={<PageSkeleton />}>
      {(s) => <AssistantBody s={s} />}
    </AppShell>
  );
}

/** A prompt passed in the address (`/assistant?ask=…`, from the floating chat button) is asked on arrival. */
function askFromUrl(s: AppState) {
  const q = new URLSearchParams(window.location.search).get("ask")?.trim();
  return q ? makeTurn(q.slice(0, 500), s) : null;
}

function AssistantBody({ s }: { s: AppState }) {
  const [first] = useState(() => askFromUrl(s));
  const [msgs, setMsgs] = useState<Msg[]>(first?.msgs ?? []);
  const { live, setLive, announce, setAnnounce } = useStreamedAnswer(msgs, first?.live);
  const [q, setQ] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Drop ?ask= from the address so a refresh doesn't ask again.
  useEffect(() => {
    if (!window.location.search.includes("ask=")) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("ask");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: reduceMotion() ? "auto" : "smooth" });
  }, [msgs.length, live?.phase, live?.shown]);

  const busy = live !== null;

  function ask(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    const turn = makeTurn(clean, s);
    setMsgs((m) => [...m, ...turn.msgs]);
    setLive(turn.live);
    setAnnounce("");
    setQ("");
  }

  function newChat() {
    setMsgs([]);
    setLive(null);
    setAnnounce("");
    setQ("");
    inputRef.current?.focus();
  }

  const prompts = promptsFor(s);

  return (
    <section aria-labelledby="ai-h" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-peach text-gold-text">
          <Bot aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="ai-h" className="flex items-center gap-2 text-sm font-semibold">
            Ask in your own words <Chip>Demo</Chip>
          </h2>
          <p className="truncate text-xs text-muted">Answers come from your own records on this device.</p>
        </div>
        {msgs.length ? (
          <button type="button" className={btnOutline("sm")} onClick={newChat}>
            <RotateCcw aria-hidden="true" className="size-4" /> New chat
          </button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {msgs.length === 0 ? (
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold leading-tight">Hi {tidy(firstName(s))}, what would you like to know?</p>
            <p className="mt-2 text-sm text-muted">Ask about your property in your own words, or pick a question below.</p>
            <ul className="mt-6 grid gap-2.5 text-left sm:grid-cols-2">
              {prompts.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <button
                    type="button"
                    onClick={() => ask(text)}
                    className={cn("ps-press flex w-full items-center gap-3 rounded-[var(--radius)] border border-line bg-white px-4 py-3 text-left text-sm text-ink hover:border-rule", focusRing)}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-card text-gold-text">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    {text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="mx-auto max-w-2xl space-y-5" aria-label="Conversation">
            {msgs.map((m) => {
              if (m.role === "user") {
                return (
                  <li key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-line rounded-[var(--radius)] bg-ink px-4 py-2.5 text-sm leading-relaxed text-white">
                      <span className="sr-only">You: </span>
                      {m.text}
                    </p>
                  </li>
                );
              }
              const isLive = live?.id === m.id;
              const thinking = isLive && live.phase === "thinking";
              const shown = isLive ? tokens(m.text).slice(0, live.shown).join("") : m.text;
              return (
                <li key={m.id} className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)] bg-ink text-white" aria-hidden="true">
                    <Bot className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="sr-only">Propsights:</p>
                    {thinking ? (
                      <p className="flex items-center gap-2 py-1.5 text-sm text-muted">
                        <span className="flex gap-1" aria-hidden="true">
                          <span className="size-1.5 animate-pulse rounded-full bg-muted" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted [animation-delay:150ms]" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted [animation-delay:300ms]" />
                        </span>
                        Checking your records…
                      </p>
                    ) : (
                      <div className="rounded-[var(--radius)] bg-card px-4 py-3">
                        <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{shown}</p>
                        {!isLive && m.sources?.length ? (
                          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                            From: {m.sources.map((src) => <Chip key={src} tone="gold">{src}</Chip>)}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <p className="sr-only" aria-live="polite" role="status">
        {announce}
      </p>

      <form
        className="border-t border-line px-4 py-3 sm:px-5"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <label htmlFor="ai-q" className="sr-only">
            Your question
          </label>
          <textarea
            id="ai-q"
            ref={inputRef}
            rows={1}
            maxLength={500}
            className={cn(textarea, "max-h-36 min-h-11 flex-1 resize-none py-2.5")}
            placeholder={s.property ? `Ask about ${tidy(s.property.street)}…` : "Ask about your property…"}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                ask(q);
              }
            }}
          />
          <button type="submit" className={cn(btnGold("md"), "px-4")} disabled={busy || !q.trim()}>
            <ArrowUp aria-hidden="true" className="size-4" />
            <span className="max-sm:sr-only">Ask</span>
          </button>
        </div>
        <p className="mx-auto mt-2 max-w-2xl text-[11px] text-muted">
          Demo: answers are built from what you entered in Propsights. Nothing is sent anywhere. For more, see{" "}
          <Link href="/help" className="font-semibold text-gold-text underline-offset-4 hover:underline">
            Help
          </Link>
          .
        </p>
      </form>
    </section>
  );
}

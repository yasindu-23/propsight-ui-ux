"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bell, CalendarClock, FileText, Home, ListTodo, MessageCircle, RotateCcw, Wrench } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { addressLine, firstName, formatDate, formatMoney, uid, type AppState } from "@/lib/app-store";
import { btnGold, btnOutline, cn, focusRing, textarea } from "@/lib/ui";
import { attentionItems } from "../dashboard";
import { AppShell } from "../app-shell";
import { tidy } from "../steps/report-personal";
import { PageSkeleton } from "../skeletons";

export function AssistantPage() {
  return (
    <AppShell title="AI assistant" fill skeleton={<PageSkeleton />}>
      {(s) => <AssistantBody s={s} />}
    </AppShell>
  );
}

/* ---------- Rule-based answers from the user's own records (demo: no AI call, no network) ---------- */

type Answer = { text: string; sources: string[] };

const DAY = 24 * 60 * 60 * 1000;
const todayIso = () => new Date().toISOString().slice(0, 10);
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

function list(lines: string[]) {
  return lines.map((l) => `• ${l}`).join("\n");
}

export function answerFor(q: string, s: AppState): Answer {
  const p = s.property;
  // Ignore the street name itself, so "12 Check Street" isn't read as a question about checks.
  const t = p?.street ? q.toLowerCase().replaceAll(p.street.toLowerCase(), " ") : q.toLowerCase();
  const openTasks = s.tasks.filter((x) => !x.done);

  if (/renew|compliance|safety|smoke|check/.test(t)) {
    const dated = s.compliance.filter((c) => c.renews).sort((a, b) => a.renews.localeCompare(b.renews));
    if (!s.compliance.length) return { text: "You haven't recorded any safety checks yet. Add one on your property and I'll remind you before it's due.", sources: ["Your safety checks"] };
    if (!dated.length) return { text: `You have ${s.compliance.length} safety check(s) recorded, but none has a renewal date yet. Add a date so I can remind you.`, sources: ["Your safety checks"] };
    const [next, ...rest] = dated;
    let text = `Your next renewal is "${next.title}" (${next.kind}) on ${formatDate(next.renews)}.`;
    if (rest.length) text += `\n\nAfter that:\n${list(rest.map((c) => `${c.title}: ${formatDate(c.renews)}`))}`;
    return { text, sources: ["Your safety checks"] };
  }

  if (/repair|issue|maint|fix|leak|broken/.test(t)) {
    if (!s.issues.length) return { text: "No repairs are logged. When something breaks, add it on your property so it doesn't get forgotten.", sources: ["Your repairs"] };
    return { text: `You have ${s.issues.length} open repair(s):\n${list(s.issues.map((i) => (i.notes ? `${i.title}: ${i.notes}` : i.title)))}`, sources: ["Your repairs"] };
  }

  if (/task|to.?do|overdue/.test(t)) {
    if (!openTasks.length) return { text: "You have no open tasks. Nice work.", sources: ["Your tasks"] };
    const sorted = [...openTasks].sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    const overdue = sorted.filter((x) => x.due && x.due < todayIso()).length;
    let text = `You have ${openTasks.length} open task(s):\n${list(sorted.map((x) => `${x.title}${x.due ? ` (due ${formatDate(x.due)})` : ""}`))}`;
    if (overdue) text += `\n\n${overdue} of them ${overdue === 1 ? "is" : "are"} overdue.`;
    return { text, sources: ["Your tasks"] };
  }

  if (/document|file|paper|photo|lease|contract/.test(t)) {
    if (!s.documents.length && !s.photos.length) return { text: "You haven't added any documents or photos yet. Upload your lease, insurance or rates notices so they're in one place.", sources: ["Your documents"] };
    let text = `You've stored ${s.documents.length} document(s) and ${s.photos.length} photo(s).`;
    if (s.documents.length) text += `\n\nDocuments:\n${list(s.documents.slice(0, 8).map((d) => `${d.name}${d.kind ? ` (${d.kind})` : ""}`))}`;
    if (s.documents.length > 8) text += `\n…and ${s.documents.length - 8} more.`;
    return { text, sources: ["Your documents", "Your photos"] };
  }

  if (/accountant|tax/.test(t)) {
    const a = s.accountant;
    if (!a.invited) return { text: "You haven't invited your accountant yet. Invite them and they can see the documents you choose to share, which makes tax time easier.", sources: ["Your accountant invite"] };
    return { text: `${a.name || a.email}${a.firm ? ` from ${a.firm}` : ""} is invited. They can see the documents you share, and you can message them from Messages.`, sources: ["Your accountant invite"] };
  }

  if (/area|suburb|news|intelligence|market/.test(t)) {
    const i = s.intelligence;
    if (!i.on) return { text: `Area intelligence is off. Turn it on and I'll send you news${p ? ` about ${p.suburb}` : ""} that could affect your property.`, sources: ["Your area intelligence settings"] };
    return { text: `Area intelligence is on${p ? ` for ${p.suburb}` : ""}. You'll get a ${i.frequency.toLowerCase()} update${i.topics.length ? ` about ${i.topics.join(", ").toLowerCase()}` : ""}.`, sources: ["Your area intelligence settings"] };
  }

  if (/value|worth|price/.test(t)) {
    if (!p) return { text: "Add a property first and I'll show its value here.", sources: ["Your property"] };
    if (p.value == null) return { text: `You haven't added a value for ${p.street} yet. Add your estimate on the property page.`, sources: ["Your property"] };
    return { text: `Your own estimate for ${p.street} is ${formatMoney(p.value, p.country)}. This is the number you entered, not a valuation.`, sources: ["Your property"] };
  }

  if (/summar|overview|about my|tell me/.test(t)) {
    if (!p) return { text: "Add a property first and I'll summarise it for you.", sources: ["Your property"] };
    const text =
      `${addressLine(p)} is a ${p.beds}-bed, ${p.baths}-bath ${p.type.toLowerCase()} with ${p.cars} car space(s).\n\n` +
      list([
        `Value: ${formatMoney(p.value, p.country)}`,
        `Open tasks: ${openTasks.length}`,
        `Open repairs: ${s.issues.length}`,
        `Safety checks: ${s.compliance.length}`,
        `Documents and photos: ${s.documents.length + s.photos.length}`,
      ]);
    return { text, sources: ["Your property", "Your tasks", "Your repairs", "Your safety checks", "Your documents"] };
  }

  if (/goal|plan/.test(t)) {
    if (!s.goals.length) return { text: "You haven't picked any goals yet. You can choose them in setup.", sources: ["Your goals"] };
    return { text: `Your goals:\n${list(s.goals)}`, sources: ["Your goals"] };
  }

  if (/attention|week|urgent|today|next|need/.test(t)) {
    const items = attentionItems(s);
    if (!items.length) return { text: "Nothing is waiting on you right now. New tasks, repairs and renewals will show here.", sources: ["Your tasks", "Your repairs", "Your safety checks"] };
    const soon = items.filter((i) => !i.date || i.date <= inDays(7));
    const later = items.filter((i) => i.date && i.date > inDays(7));
    const line = (i: (typeof items)[number]) => `${i.title} (${i.kind.toLowerCase()}, ${i.meta.charAt(0).toLowerCase() + i.meta.slice(1)})`;
    let text = soon.length ? `This week${p ? ` at ${p.street}` : ""}:\n${list(soon.map(line))}` : `Nothing is due this week${p ? ` at ${p.street}` : ""}.`;
    if (later.length) text += `\n\nComing up later:\n${list(later.slice(0, 4).map(line))}`;
    return { text, sources: ["Your tasks", "Your repairs", "Your safety checks"] };
  }

  return {
    text: "In this demo I can answer questions about your own records: what needs your attention, renewals, tasks, repairs, documents, your accountant, area news and a summary of your property. Try one of those.",
    sources: [],
  };
}

function promptsFor(s: AppState) {
  const street = s.property ? tidy(s.property.street) : undefined;
  return [
    { icon: Bell, text: street ? `What needs my attention this week at ${street}?` : "What needs my attention this week?" },
    { icon: CalendarClock, text: "When is my next renewal?" },
    { icon: ListTodo, text: "Which tasks are still open?" },
    { icon: Wrench, text: "What repairs are logged?" },
    { icon: Home, text: street ? `Summarise ${street}` : "Summarise my property" },
    { icon: FileText, text: "What documents have I stored?" },
  ];
}

/* ---------- Chat ---------- */

type Msg = { id: string; role: "user" | "assistant"; text: string; sources?: string[] };
/** The answer being shown: first a short "thinking" pause, then words appear one by one. */
type Live = { id: string; phase: "thinking" | "typing"; shown: number };

const tokens = (text: string) => text.match(/\s*\S+\s*/g) ?? [];
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeTurn(q: string, s: AppState): { msgs: Msg[]; live: Live } {
  const a = answerFor(q, s);
  const id = uid();
  return {
    msgs: [
      { id: uid(), role: "user", text: q },
      { id, role: "assistant", text: a.text, sources: a.sources },
    ],
    live: { id, phase: "thinking", shown: 0 },
  };
}

/** A prompt passed in the address (`/assistant?ask=…`, from the floating chat button) is asked on arrival. */
function askFromUrl(s: AppState) {
  const q = new URLSearchParams(window.location.search).get("ask")?.trim();
  return q ? makeTurn(q.slice(0, 500), s) : null;
}

function AssistantBody({ s }: { s: AppState }) {
  const [first] = useState(() => askFromUrl(s));
  const [msgs, setMsgs] = useState<Msg[]>(first?.msgs ?? []);
  const [live, setLive] = useState<Live | null>(first?.live ?? null);
  const [announce, setAnnounce] = useState("");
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

  // Thinking pause, then stream the answer word by word (all at once with reduced motion).
  useEffect(() => {
    if (!live) return;
    const msg = msgs.find((m) => m.id === live.id);
    if (!msg) return;
    const total = tokens(msg.text).length;
    const reduced = reduceMotion();
    const timer = window.setTimeout(
      () => {
        if (live.phase === "thinking") {
          setLive(reduced ? { ...live, phase: "typing", shown: total } : { ...live, phase: "typing", shown: 0 });
        } else if (live.shown < total) {
          setLive({ ...live, shown: Math.min(total, live.shown + 2) });
        } else {
          setLive(null);
          setAnnounce(`Propsights answered: ${msg.text}`);
        }
      },
      live.phase === "thinking" ? (reduced ? 250 : 900) : 40,
    );
    return () => window.clearTimeout(timer);
  }, [live, msgs]);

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
    <section aria-labelledby="ai-h" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-white">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] bg-ink text-white">
          <MessageCircle aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="ai-h" className="flex items-center gap-2 text-lg font-semibold">
            Ask Propsights <Chip>Demo</Chip>
          </h2>
          <p className="truncate text-sm text-muted">Answers come from your own records on this device.</p>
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
            <p className="mt-2 text-[15px] text-muted">Ask about your property in your own words, or pick a question below.</p>
            <ul className="mt-6 grid gap-2.5 text-left sm:grid-cols-2">
              {prompts.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <button
                    type="button"
                    onClick={() => ask(text)}
                    className={cn("ps-press flex w-full items-center gap-3 rounded-[var(--radius)] border border-line bg-white px-4 py-3 text-left text-[15px] text-ink hover:border-rule", focusRing)}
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
                    <p className="max-w-[85%] whitespace-pre-line rounded-[var(--radius)] bg-ink px-4 py-2.5 text-[15px] leading-relaxed text-white">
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
                    <MessageCircle className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="sr-only">Propsights:</p>
                    {thinking ? (
                      <p className="flex items-center gap-2 py-1.5 text-[15px] text-muted">
                        <span className="flex gap-1" aria-hidden="true">
                          <span className="size-1.5 animate-pulse rounded-full bg-muted" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted [animation-delay:150ms]" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted [animation-delay:300ms]" />
                        </span>
                        Checking your records…
                      </p>
                    ) : (
                      <div className="rounded-[var(--radius)] bg-card px-4 py-3">
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink">{shown}</p>
                        {!isLive && m.sources?.length ? (
                          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-muted">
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
        <p className="mx-auto mt-2 max-w-2xl text-[13px] text-muted">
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

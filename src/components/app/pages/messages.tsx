"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send, UserPlus } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { sampleThreads } from "@/content/dummy-data";
import { firstName, hasSamples, initials, uid, type AppState } from "@/lib/app-store";
import { btnGold, btnOutline, btnOutlineIcon, cn, focusRing, input } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { tidy } from "../steps/report-personal";
import { PageSkeleton } from "../skeletons";

export function MessagesPage() {
  return (
    <AppShell title="Messages" fill skeleton={<PageSkeleton />}>
      {(s) => <MessagesBody s={s} />}
    </AppShell>
  );
}

type Msg = { id: string; from: "me" | "them"; text: string; at: number };
type Thread = { id: string; name: string; role: string; reply: string; msgs: Msg[] };

/** Event handlers only (not render). */
const now = () => Date.now();

const timeFmt = new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" });
function when(at: number) {
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString() ? timeFmt.format(d) : dayFmt.format(d);
}

/** Conversations seeded from the user's own setup. Nothing here is sent anywhere. */
function seedThreads(s: AppState): Thread[] {
  const since = s.session?.since ?? Date.now();
  const name = tidy(firstName(s));
  const street = s.property ? tidy(s.property.street) : undefined;
  const threads: Thread[] = [];
  const a = s.accountant;
  if (a.invited) {
    threads.push({
      id: "accountant",
      name: a.name ? tidy(a.name) : a.email,
      role: a.firm ? `Accountant, ${a.firm}` : "Your accountant",
      reply: `Thanks ${name}, got it. I'll take a look and come back to you.`,
      msgs: [
        {
          id: uid(),
          from: "them",
          text: `Hi ${name}, thanks for the invite. I can see the documents you share with me${street ? ` for ${street}` : ""}. Message me here any time, especially before tax time.`,
          at: since + 60_000,
        },
      ],
    });
  }
  if (hasSamples(s) && street)
    threads.push(
      ...sampleThreads(street).map((t) => ({
        id: t.id,
        name: t.name,
        role: t.role,
        reply: t.reply,
        msgs: [{ id: uid(), from: "them" as const, text: t.text, at: Date.now() - t.hoursAgo * 3_600_000 }],
      })),
    );
  threads.push({
    id: "team",
    name: "Propsights team",
    role: "Support",
    reply: "Thanks for your message. Our team usually replies within one working day.",
    msgs: [
      {
        id: uid(),
        from: "them",
        text: `Welcome to Propsights, ${name}! This is where you can talk to your accountant, agent or property manager in one place, instead of long email threads.`,
        at: since,
      },
      {
        id: uid(),
        from: "them",
        text: "If anything is unclear or not working, reply here and we'll help.",
        at: since + 1_000,
      },
    ],
  });
  return threads;
}

function MessagesBody({ s }: { s: AppState }) {
  const [threads, setThreads] = useState<Thread[]>(() => seedThreads(s));
  /** Open conversation. On phones `null` shows the list; on larger screens the first one shows. */
  const [open, setOpen] = useState<string | null>(null);
  const [unread, setUnread] = useState<string[]>(() => threads.map((t) => t.id));
  const [typing, setTyping] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const timers = useRef<number[]>([]);
  const endRef = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const activeId = open ?? threads[0]?.id ?? null;
  const active = threads.find((t) => t.id === activeId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [activeId, active?.msgs.length, typing.length]);

  function select(id: string) {
    setOpen(id);
    setUnread((u) => u.filter((x) => x !== id));
    setDraft("");
  }

  function send() {
    const text = draft.trim();
    if (!text || !active) return;
    const id = active.id;
    const add = (m: Msg) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, msgs: [...t.msgs, m] } : t)));
    add({ id: uid(), from: "me", text, at: now() });
    setUnread((u) => u.filter((x) => x !== id));
    setDraft("");
    inputRef.current?.focus();
    if (typing.includes(id)) return;
    // Demo auto-reply: "typing…", then the reply.
    timers.current.push(
      window.setTimeout(() => setTyping((t) => [...t, id]), 700),
      window.setTimeout(() => {
        setTyping((t) => t.filter((x) => x !== id));
        add({ id: uid(), from: "them", text: active.reply, at: now() });
      }, 2200),
    );
  }

  const last = (t: Thread) => t.msgs[t.msgs.length - 1];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <p className="shrink-0 text-xs text-muted">
        <Chip>Demo</Chip> Messages stay on this device and replies are automatic.
      </p>

      <div className="grid min-h-0 grid-cols-1 flex-1 overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[280px_minmax(0,1fr)]">
        {/* Conversation list */}
        <nav aria-label="Conversations" className={cn("flex min-h-0 flex-col border-line md:flex md:border-r", open ? "hidden" : "flex")}>
          <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Conversations</h2>
          <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
            {threads.map((t) => {
              const isActive = t.id === activeId;
              const isUnread = unread.includes(t.id);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => select(t.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn("flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-card", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0", isActive && "md:bg-peach/50")}
                  >
                    <Avatar name={t.name} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={cn("min-w-0 flex-1 truncate text-sm", isUnread ? "font-bold" : "font-semibold")}>{t.name}</span>
                        <span className="shrink-0 text-[11px] text-muted">{when(last(t).at)}</span>
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {last(t).from === "me" ? "You: " : ""}
                        {last(t).text}
                      </span>
                    </span>
                    {isUnread ? (
                      <span className="mt-2 size-2.5 shrink-0 rounded-full bg-gold">
                        <span className="sr-only">Unread</span>
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {!s.accountant.invited ? (
            <div className="border-t border-line bg-card/60 p-4">
              <p className="text-sm font-semibold">Bring your accountant in</p>
              <p className="mt-0.5 text-xs text-muted">Invite them and you can message them here.</p>
              <Link href="/onboarding/5" className={cn(btnOutline("sm"), "mt-3")}>
                <UserPlus aria-hidden="true" className="size-4" /> Invite your accountant
              </Link>
            </div>
          ) : null}
        </nav>

        {/* Thread */}
        <section aria-label={active ? `Conversation with ${active.name}` : "Conversation"} className={cn("min-h-0 flex-col md:flex", open ? "flex" : "hidden")}>
          {active ? (
            <>
              <div className="flex items-center gap-3 border-b border-line px-3 py-2.5 sm:px-4">
                <button type="button" className={cn(btnOutlineIcon, "size-10 md:hidden")} onClick={() => setOpen(null)}>
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  <span className="sr-only">Back to conversations</span>
                </button>
                <Avatar name={active.name} />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold">{active.name}</h2>
                  <p className="truncate text-xs text-muted">{active.role}</p>
                </div>
              </div>

              <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-background/40 px-4 py-5" aria-live="polite" aria-relevant="additions" aria-label="Messages">
                {active.msgs.map((m) => (
                  <li key={m.id} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[80%] rounded-[var(--radius)] px-3.5 py-2.5", m.from === "me" ? "bg-ink text-white" : "border border-line bg-white text-ink")}>
                      <p className="sr-only">{m.from === "me" ? "You" : active.name}:</p>
                      <p className="whitespace-pre-line text-sm leading-relaxed">{m.text}</p>
                      <p className={cn("mt-1 text-[11px]", m.from === "me" ? "text-white/75" : "text-muted")}>{when(m.at)}</p>
                    </div>
                  </li>
                ))}
                {typing.includes(active.id) ? (
                  <li className="text-xs text-muted">
                    {active.name} is typing…
                  </li>
                ) : null}
                <li ref={endRef} aria-hidden="true" />
              </ol>

              <form
                className="flex items-center gap-2 border-t border-line p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <label htmlFor="msg-draft" className="sr-only">
                  Message {active.name}
                </label>
                <input
                  id="msg-draft"
                  ref={inputRef}
                  className={cn(input, "flex-1")}
                  placeholder={`Message ${active.name}…`}
                  autoComplete="off"
                  maxLength={1000}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button type="submit" className={cn(btnGold("md"), "px-4")} disabled={!draft.trim()}>
                  <Send aria-hidden="true" className="size-4" />
                  <span className="max-sm:sr-only">Send</span>
                </button>
              </form>
            </>
          ) : (
            <p className="m-auto max-w-xs px-6 text-center text-sm text-muted">No conversations yet. Invite your accountant to start one.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-peach text-xs font-semibold text-gold-text">
      {name === "Propsights team" ? "P" : initials(name)}
    </span>
  );
}

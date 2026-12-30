"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, History, MessageCircle, Send, Sparkles, SquarePen, X } from "lucide-react";
import { firstName, type AppState } from "@/lib/app-store";
import { makeTurn, promptsFor, reduceMotion, tokens, useStreamedAnswer, type Msg } from "@/lib/assistant";
import { addTurn, setChatOpen, showChat, useChats } from "@/lib/chat-store";
import { cn, focusRing } from "@/lib/ui";
import { tidy } from "./steps/report-personal";

const NO_MSGS: Msg[] = [];
const STARTERS = 3;

/**
 * Staging's chat bot: a round button in the corner that opens a panel on the right (full width on phones).
 * The page behind stays usable. Answers come from the user's own demo records, as on the AI assistant page.
 */
export function ChatWidget({ s }: { s: AppState }) {
  const { open, activeId, chats } = useChats();
  const owner = String(s.session?.since ?? "");
  const mine = chats.filter((c) => c.owner === owner);
  const msgs = mine.find((c) => c.id === activeId)?.msgs ?? NO_MSGS;
  const { live, setLive, announce, setAnnounce } = useStreamedAnswer(msgs);
  const [history, setHistory] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const busy = live !== null;

  // Keep the newest words in view (only the conversation scrolls, never the page).
  useEffect(() => {
    const el = scrollRef.current;
    if (el && msgs.length) el.scrollTo({ top: el.scrollHeight, behavior: reduceMotion() ? "auto" : "smooth" });
  }, [msgs.length, live?.phase, live?.shown, open, history]);

  // After the paint, once the panel can take focus.
  const focusSoon = (el: () => HTMLElement | null) => requestAnimationFrame(() => el()?.focus({ preventScroll: true }));

  function show() {
    setChatOpen(true);
    focusSoon(() => inputRef.current);
  }

  function hide() {
    setChatOpen(false);
    focusSoon(() => launcherRef.current);
  }

  function go(id: string | null) {
    setLive(null);
    setAnnounce("");
    setHistory(false);
    showChat(id);
    focusSoon(() => inputRef.current);
  }

  function ask(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    const turn = makeTurn(clean, s);
    addTurn(owner, turn.msgs);
    setLive(turn.live);
    setAnnounce("");
    setQ("");
  }

  const tool = cn("flex size-9 items-center justify-center rounded-[var(--radius)] text-muted transition-colors hover:bg-card hover:text-ink disabled:opacity-40", focusRing);

  return (
    <>
      <div
        role="dialog"
        aria-label="Propsights Assistant"
        inert={!open}
        onKeyDown={(e) => {
          if (e.key === "Escape") hide();
        }}
        className={cn("ps-chat fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-white sm:max-w-[420px] print:hidden", open && "is-open")}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-line p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-gold-text">
            <Sparkles aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold leading-tight">Propsights Assistant</h2>
            <p className="mt-0.5 truncate text-[13px] text-muted">Answers from your records</p>
          </div>
          <div className="flex shrink-0 items-center">
            <button type="button" className={cn(tool, history && "bg-card text-ink")} aria-label={history ? "Back to chat" : "Chat history"} title="Chat history" aria-pressed={history} onClick={() => setHistory((v) => !v)}>
              <History aria-hidden="true" className="size-[18px]" />
            </button>
            <button type="button" className={tool} aria-label="New chat" title="New chat" disabled={busy} onClick={() => go(null)}>
              <SquarePen aria-hidden="true" className="size-[18px]" />
            </button>
            <button type="button" className={tool} aria-label="Close chat" title="Close" onClick={hide}>
              <X aria-hidden="true" className="size-[18px]" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-card/60 p-4">
          {history ? (
            mine.length ? (
              <ul className="space-y-2" aria-label="Chat history">
                {mine.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => go(c.id)} className={cn("ps-press flex w-full items-center gap-3 rounded-[var(--radius)] border border-line bg-white px-4 py-3 text-left text-[15px] hover:border-rule", focusRing)}>
                      <span className="min-w-0 flex-1 truncate">{c.msgs[0].text}</span>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-10 text-center text-[15px] text-muted">Your chats will show here.</p>
            )
          ) : (
            <>
              <ol className="space-y-3" aria-label="Conversation">
                <Bubble from="assistant">Hi {tidy(firstName(s))}, what would you like to know?</Bubble>
                {msgs.map((m) => {
                  const mineLive = live?.id === m.id ? live : null;
                  return (
                    <Bubble key={m.id} from={m.role}>
                      {mineLive?.phase === "thinking" ? <Dots /> : mineLive ? tokens(m.text).slice(0, mineLive.shown).join("") : m.text}
                    </Bubble>
                  );
                })}
              </ol>
              {msgs.length ? null : (
                <ul className="mt-4 space-y-2" aria-label="Suggested questions">
                  {promptsFor(s)
                    .slice(0, STARTERS)
                    .map(({ icon: Icon, text }) => (
                      <li key={text}>
                        <button type="button" onClick={() => ask(text)} className={cn("ps-press flex w-full items-center gap-3 rounded-[var(--radius)] border border-line bg-white px-3.5 py-2.5 text-left text-sm hover:border-rule", focusRing)}>
                          <Icon aria-hidden="true" className="size-4 shrink-0 text-gold-text" />
                          {text}
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </>
          )}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>

        {history ? null : (
          <form
            className="shrink-0 border-t border-line p-3"
            onSubmit={(e) => {
              e.preventDefault();
              ask(q);
            }}
          >
            <div className="flex items-end gap-2 rounded-2xl border border-line bg-white p-1.5 pl-4 transition-colors focus-within:border-rule">
              <label htmlFor="chat-q" className="sr-only">
                Message the assistant
              </label>
              <textarea
                id="chat-q"
                ref={inputRef}
                rows={1}
                maxLength={500}
                value={q}
                placeholder="Ask anything…"
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    ask(q);
                  }
                }}
                className="field-sizing-content max-h-36 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-base placeholder:text-muted/80 focus:outline-none sm:text-[15px]"
              />
              <button type="submit" aria-label="Send message" disabled={busy || !q.trim()} className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-white transition-colors hover:bg-gold-hover disabled:bg-paper disabled:text-muted", focusRing)}>
                <Send aria-hidden="true" className="size-4" />
              </button>
            </div>
          </form>
        )}
      </div>

      <button
        ref={launcherRef}
        type="button"
        aria-label="Open chat"
        aria-expanded={open}
        onClick={show}
        className={cn("ps-chat-button fixed bottom-5 right-5 z-40 flex size-14 items-center justify-center rounded-full bg-gold text-white hover:bg-gold-hover sm:bottom-6 sm:right-6 print:hidden", focusRing, open && "is-hidden")}
      >
        <MessageCircle aria-hidden="true" className="size-6" />
      </button>
    </>
  );
}

function Bubble({ from, children }: { from: Msg["role"]; children: React.ReactNode }) {
  const user = from === "user";
  return (
    <li className={cn("flex", user && "justify-end")}>
      <div className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed", user ? "rounded-br-md bg-gold text-white" : "rounded-bl-md border border-line bg-white")}>
        <span className="sr-only">{user ? "You: " : "Propsights: "}</span>
        {children}
      </div>
    </li>
  );
}

function Dots() {
  return (
    <span className="flex h-6 items-center gap-1">
      <span className="sr-only">Checking your records…</span>
      {[0, 150, 300].map((d) => (
        <span key={d} aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  );
}

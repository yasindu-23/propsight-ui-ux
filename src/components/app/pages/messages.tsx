"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Inbox, MailOpen, Paperclip, PenLine, Send, Trash2, UserPlus, X } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { sampleThreads } from "@/content/dummy-data";
import { firstName, hasSamples, initials, uid, type AppState } from "@/lib/app-store";
import { btnGold, btnInk, btnOutline, btnOutlineIcon, cn, focusRing, input, label as labelCls, textarea } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { SearchBox, Tabs, Modal } from "../kit";
import { tidy } from "../steps/report-personal";
import { PageSkeleton } from "../skeletons";

export function MessagesPage() {
  return (
    <AppShell title="Messages" fill skeleton={<PageSkeleton />}>
      {(s) => <MessagesBody s={s} />}
    </AppShell>
  );
}

type Msg = { id: string; from: "me" | "them"; text: string; at: number; files?: string[] };
type Thread = { id: string; name: string; role: string; reply: string; msgs: Msg[] };
const TOPICS = ["General", "Maintenance", "Lease", "Financial"];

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
  const [show, setShow] = useState<"all" | "unread">("all");
  const [query, setQuery] = useState("");
  const [typing, setTyping] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [writing, setWriting] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
    setFiles([]);
    setDeleting(false);
  }

  /** Adds the message, then the demo auto-reply: "typing…", then the reply. */
  function post(to: Thread, text: string, attached: string[]) {
    const id = to.id;
    const add = (m: Msg) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, msgs: [...t.msgs, m] } : t)));
    add({ id: uid(), from: "me", text, at: now(), files: attached.length ? attached : undefined });
    setUnread((u) => u.filter((x) => x !== id));
    if (typing.includes(id)) return;
    timers.current.push(
      window.setTimeout(() => setTyping((t) => [...t, id]), 700),
      window.setTimeout(() => {
        setTyping((t) => t.filter((x) => x !== id));
        add({ id: uid(), from: "them", text: to.reply, at: now() });
      }, 2200),
    );
  }

  function send() {
    const text = draft.trim();
    if ((!text && !files.length) || !active) return;
    post(active, text, files);
    setDraft("");
    setFiles([]);
    inputRef.current?.focus();
  }

  const last = (t: Thread) => t.msgs[t.msgs.length - 1];
  const q = query.trim().toLowerCase();
  // The open conversation stays in the Unread list until you leave the tab, so it doesn't vanish as you read it.
  const listed = threads.filter((t) => (show === "all" || unread.includes(t.id) || t.id === open) && (!q || `${t.name} ${t.role} ${t.msgs.map((m) => m.text).join(" ")}`.toLowerCase().includes(q)));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          <Chip>Demo</Chip> Messages stay on this device and replies are automatic.
        </p>
        <button type="button" aria-haspopup="dialog" className={btnGold("sm")} disabled={!threads.length} onClick={() => setWriting(true)}>
          <PenLine aria-hidden="true" className="size-3.5" /> New message
        </button>
      </div>
      {writing ? (
        <NewMessage
          threads={threads}
          onClose={() => setWriting(false)}
          onSend={(ids, text) => {
            threads.filter((t) => ids.includes(t.id)).forEach((t) => post(t, text, []));
            setShow("all");
            setQuery("");
            select(ids[0]);
            setWriting(false);
          }}
        />
      ) : null}

      <div className="grid min-h-0 grid-cols-1 flex-1 overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[320px_minmax(0,1fr)]">
        {/* Conversation list */}
        <nav aria-label="Conversations" className={cn("flex min-h-0 flex-col overflow-y-auto border-line md:flex md:border-r", open ? "hidden" : "flex")}>
          <div className="shrink-0 space-y-2.5 border-b border-line p-3">
            <h2 className="sr-only">Conversations</h2>
            <Tabs
              label="Conversations"
              value={show}
              onChange={setShow}
              options={[
                { id: "all", label: "All", icon: Inbox, count: threads.length },
                { id: "unread", label: "Unread", icon: MailOpen, count: unread.length },
              ]}
            />
            <SearchBox label="Search conversations" placeholder="Search conversations" value={query} onChange={setQuery} className="w-full" />
          </div>
          <ul className="flex-1 shrink-0 divide-y divide-line">
            {listed.length ? null : <li className="px-4 py-6 text-center text-sm text-muted">{q ? "No conversations match." : "You've read everything."}</li>}
            {listed.map((t) => {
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
                        <span className={cn("min-w-0 flex-1 truncate text-sm", isUnread ? "font-semibold" : "font-medium")}>{t.name}</span>
                        <span className="shrink-0 text-[11px] text-muted">{when(last(t).at)}</span>
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {last(t).from === "me" ? "You: " : ""}
                        {last(t).text || last(t).files?.join(", ")}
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
            <div className="shrink-0 border-t border-line bg-card/60 p-4">
              <p className="text-sm font-medium">Bring your accountant in</p>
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
                  <h2 className="truncate text-lg font-medium leading-tight">{active.name}</h2>
                  <p className="truncate text-xs text-muted">{active.role}</p>
                </div>
                {deleting ? (
                  <span role="group" aria-label="Delete this conversation?" className="ml-auto flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      className={btnInk("sm")}
                      onClick={() => {
                        setThreads((ts) => ts.filter((t) => t.id !== active.id));
                        setUnread((u) => u.filter((x) => x !== active.id));
                        setOpen(null);
                        setDeleting(false);
                      }}
                    >
                      Delete
                    </button>
                    <button type="button" className={btnOutline("sm")} onClick={() => setDeleting(false)}>
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button type="button" aria-label={`Delete conversation with ${active.name}`} title="Delete conversation" onClick={() => setDeleting(true)} className={cn("ml-auto flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-danger sm:size-9", focusRing)}>
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                )}
              </div>

              <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-card px-4 py-5" aria-live="polite" aria-relevant="additions" aria-label="Messages">
                {active.msgs.map((m) => (
                  <li key={m.id} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[80%] rounded-2xl px-4 py-2.5", m.from === "me" ? "rounded-br-md bg-gold text-ink" : "rounded-bl-md border border-line bg-white text-ink")}>
                      <p className="sr-only">{m.from === "me" ? "You" : active.name}:</p>
                      {m.text ? <p className="whitespace-pre-line text-sm leading-relaxed">{m.text}</p> : null}
                      {m.files?.map((f, i) => (
                        <p key={i} className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                          <Paperclip aria-hidden="true" className="size-3.5 shrink-0" /> <span className="min-w-0 truncate">{f}</span>
                        </p>
                      ))}
                      <p className={cn("mt-1 text-[11px]", m.from === "me" ? "text-ink/75" : "text-muted")}>{when(m.at)}</p>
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

              {files.length ? (
                <ul aria-label="Attached" className="flex flex-wrap gap-2 border-t border-line px-3 pt-3">
                  {files.map((f, i) => (
                    <li key={i} className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-peach py-1 pl-2.5 pr-1 text-xs font-medium">
                      <Paperclip aria-hidden="true" className="size-3.5 shrink-0" /> <span className="truncate">{f}</span>
                      <button type="button" aria-label={`Remove ${f}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className={cn("flex size-7 shrink-0 items-center justify-center rounded-md hover:bg-white/70", focusRing)}>
                        <X aria-hidden="true" className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <form
                className={cn("flex items-center gap-2 p-3", !files.length && "border-t border-line")}
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <label title="Attach a file" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-card hover:text-ink has-focus-visible:ring-2 has-focus-visible:ring-gold sm:size-9">
                  <Paperclip aria-hidden="true" className="size-[18px]" />
                  <span className="sr-only">Attach a file</span>
                  <input
                    type="file"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      setFiles([...files, ...Array.from(e.target.files ?? []).map((f) => f.name)]);
                      e.target.value = "";
                    }}
                  />
                </label>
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
                <button type="submit" className={cn(btnGold("md"), "px-4")} disabled={!draft.trim() && !files.length}>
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

/** One message to one person or to several at once; each gets it in their own conversation. */
function NewMessage({ threads, onSend, onClose }: { threads: Thread[]; onSend: (ids: string[], text: string) => void; onClose: () => void }) {
  const [to, setTo] = useState<string[]>([]);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const pill = "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-gold has-focus-visible:ring-offset-2 sm:min-h-9";
  return (
    <Modal
      icon={PenLine}
      title="New message"
      text="Pick one person, or several to send to all of them."
      onClose={onClose}
      footer={
        <button
          type="button"
          className={btnGold("md")}
          onClick={() => {
            if (!to.length) return setError("Pick who it's for.");
            if (!text.trim()) return setError("Write your message.");
            onSend(to, topic === TOPICS[0] ? text.trim() : `${topic}: ${text.trim()}`);
          }}
        >
          <Send aria-hidden="true" className="size-4" /> {to.length > 1 ? `Send to ${to.length} people` : "Send"}
        </button>
      }
    >
      <fieldset>
        <legend className={labelCls}>To</legend>
        <ul className="space-y-2">
          {threads.map((t) => {
            const on = to.includes(t.id);
            return (
              <li key={t.id}>
                <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-gold", on ? "border-gold bg-peach/60" : "border-line hover:bg-card")}>
                  <input
                    type="checkbox"
                    className="size-[18px] shrink-0 accent-gold"
                    checked={on}
                    onChange={() => {
                      setTo(on ? to.filter((x) => x !== t.id) : [...to, t.id]);
                      setError("");
                    }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{t.name}</span>
                    <span className="block truncate text-xs text-muted">{t.role}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <fieldset className="mt-5">
        <legend className={labelCls}>About</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((x) => (
            <label key={x} className={cn(pill, topic === x ? "border-gold bg-peach/60 font-medium" : "border-line hover:bg-card")}>
              <input type="radio" name="topic" className="sr-only" checked={topic === x} onChange={() => setTopic(x)} />
              {topic === x ? <Check aria-hidden="true" className="size-3.5" strokeWidth={3} /> : null} {x}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor="new-message" className={cn(labelCls, "mt-5")}>
        Message
      </label>
      <textarea
        id="new-message"
        rows={4}
        maxLength={1000}
        className={textarea}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError("");
        }}
      />
      <p role="alert" className="mt-1 min-h-5 text-xs font-medium text-danger">
        {error}
      </p>
    </Modal>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-sm font-semibold text-gold-text">
      {name === "Propsights team" ? "P" : initials(name)}
    </span>
  );
}

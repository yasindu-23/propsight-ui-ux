"use client";

import { useEffect, useState } from "react";
import { Bell, CalendarClock, FileText, Home, ListTodo, Wrench } from "lucide-react";
import { tidy } from "@/components/app/steps/report-personal";
import { addressLine, formatDate, formatMoney, uid, type AppState } from "./app-store";
import { attentionItems } from "./attention";

/* The assistant's answers and typing effect, shared by the AI assistant page and the chat panel. */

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

export function promptsFor(s: AppState) {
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

export type Msg = { id: string; role: "user" | "assistant"; text: string; sources?: string[] };
/** The answer being shown: first a short "thinking" pause, then words appear one by one. */
export type Live = { id: string; phase: "thinking" | "typing"; shown: number };

export const tokens = (text: string) => text.match(/\s*\S+\s*/g) ?? [];
export const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function makeTurn(q: string, s: AppState): { msgs: Msg[]; live: Live } {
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

/** Plays one answer: a short pause, then word by word. `announce` is the finished text for screen readers. */
export function useStreamedAnswer(msgs: Msg[], first: Live | null = null) {
  const [live, setLive] = useState<Live | null>(first);
  const [announce, setAnnounce] = useState("");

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

  return { live, setLive, announce, setAnnounce };
}

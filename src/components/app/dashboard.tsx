"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Building2, Check, Circle, ListTodo, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { TOTAL_STEPS, steps } from "@/content/onboarding";
import { addressLine, firstName, formatDate, formatMoney, update, type AppState } from "@/lib/app-store";
import { btnGold, btnInk, btnOutline, cn, focusRing, panel, textarea } from "@/lib/ui";
import { AppShell, PROPERTY_ID } from "./app-shell";
import { DashboardSkeleton } from "./skeletons";

export function Dashboard() {
  return (
    <AppShell title="Dashboard" skeleton={<DashboardSkeleton />}>
      {(s) => <DashboardBody s={s} />}
    </AppShell>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

type Attention = { id: string; kind: "Task" | "Repair" | "Safety check"; title: string; meta: string; date: string; taskId?: string };

export function attentionItems(s: AppState): Attention[] {
  const items: Attention[] = [
    ...s.issues.map((i) => ({ id: i.id, kind: "Repair" as const, title: i.title, meta: "Open repair", date: "" })),
    ...s.tasks.filter((t) => !t.done).map((t) => ({ id: t.id, kind: "Task" as const, title: t.title, meta: t.due ? `Due ${formatDate(t.due)}` : t.category, date: t.due, taskId: t.id })),
    ...s.compliance.map((c) => ({ id: c.id, kind: "Safety check" as const, title: c.title, meta: c.renews ? `Renews ${formatDate(c.renews)}` : c.kind, date: c.renews })),
  ];
  // Undated repairs first, then soonest date.
  return items.sort((a, b) => (a.date || "0000").localeCompare(b.date || "0000"));
}

const kindIcon = {
  Task: <ListTodo aria-hidden="true" className="size-4" />,
  Repair: <Wrench aria-hidden="true" className="size-4" />,
  "Safety check": <ShieldCheck aria-hidden="true" className="size-4" />,
};

function DashboardBody({ s }: { s: AppState }) {
  const p = s.property;
  const items = attentionItems(s);
  const nextRenewal = s.compliance.map((c) => c.renews).filter(Boolean).sort()[0];
  const nextTask = s.tasks.filter((t) => !t.done && t.due).sort((a, b) => a.due.localeCompare(b.due))[0];

  return (
    <div className="space-y-6">
      {!s.setupDone ? (
        <div className={"flex flex-col gap-4 rounded-[1rem] border border-gold bg-peach/30 p-5 sm:flex-row sm:items-center"}>
          <div className="flex-1">
            <p className="font-semibold">Finish setting up</p>
            <p className="text-[15px] text-body">
              You stopped at step {s.step} of {TOTAL_STEPS}: {steps[s.step - 1].title.toLowerCase()}. It takes a few minutes.
            </p>
          </div>
          <Link href={`/onboarding/${s.step}`} className={btnGold("md")}>
            Continue setup
          </Link>
        </div>
      ) : null}

      <div>
        <p className="font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold leading-tight text-ink">
          {greeting()}, {firstName(s)}.
        </p>
        <p className="mt-1 text-[15px] text-muted">
          {items.length ? `${items.length} ${items.length === 1 ? "thing needs" : "things need"} your attention.` : "Nothing needs you right now."}
        </p>
      </div>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Property value" value={p ? formatMoney(p.value, p.country) : "–"} note={p?.value != null ? "Your estimate" : "Add your estimate on the property"} />
        <Kpi label="Open tasks" value={String(s.tasks.filter((t) => !t.done).length)} note={nextTask ? `Next due ${formatDate(nextTask.due)}` : "None due"} />
        <Kpi label="Open repairs" value={String(s.issues.length)} note={s.issues[0]?.title ?? "No repairs logged"} />
        <Kpi label="Safety checks" value={String(s.compliance.length)} note={nextRenewal ? `Next renewal ${formatDate(nextRenewal)}` : "None recorded yet"} />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section aria-labelledby="attn-h" className={panel}>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 id="attn-h" className="text-xl">
                Needs your attention
              </h2>
              {p ? (
                <Link href={`/properties/${PROPERTY_ID}`} className="text-sm font-semibold text-gold-text underline-offset-4 hover:underline">
                  View property
                </Link>
              ) : null}
            </div>
            {items.length ? (
              <ul className="divide-y divide-line">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-card text-gold-text">{kindIcon[i.kind]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{i.title}</span>
                      <span className="block text-sm text-muted">
                        {i.kind} · {i.meta}
                      </span>
                    </span>
                    {i.taskId ? (
                      <button
                        type="button"
                        className={btnOutline("sm")}
                        onClick={() => update((st) => ({ tasks: st.tasks.map((t) => (t.id === i.taskId ? { ...t, done: true } : t)) }))}
                      >
                        <Check aria-hidden="true" className="size-4" /> Done<span className="sr-only">: {i.title}</span>
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-[15px] text-muted">You&apos;re up to date. New tasks, repairs and renewals will show here.</p>
            )}
          </section>

          {p ? (
            <section aria-labelledby="prop-h" className={cn(panel, "flex flex-col overflow-hidden sm:flex-row")}>
              <div className="flex aspect-[16/9] items-center justify-center bg-card sm:aspect-auto sm:w-56">
                {s.photos[0]?.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.photos[0].src} alt={`Photo of ${p.street}`} className="size-full object-cover" />
                ) : (
                  <Building2 aria-hidden="true" className="size-10 text-rule" />
                )}
              </div>
              <div className="flex-1 p-5">
                <h2 id="prop-h" className="text-xl">
                  {p.street}
                </h2>
                <p className="text-[15px] text-muted">
                  {p.suburb} {p.state} {p.postcode}
                </p>
                <p className="mt-3 text-[15px]">
                  {p.type} · {p.beds} bed · {p.baths} bath · {p.cars} car
                </p>
                <Link href={`/properties/${PROPERTY_ID}`} className={cn(btnInk("sm"), "mt-4")}>
                  Open property <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
                </Link>
              </div>
            </section>
          ) : (
            <section className={cn(panel, "p-8 text-center")}>
              <Building2 aria-hidden="true" className="mx-auto size-10 text-rule" />
              <h2 className="mt-3 text-xl">No property yet</h2>
              <p className="mt-1 text-[15px] text-muted">Add your first property to see its tasks, records and area news.</p>
              <Link href="/onboarding/3" className={cn(btnOutline("md"), "mt-4")}>
                Add your property
              </Link>
            </section>
          )}
        </div>

        <div className="space-y-6">
          <Checklist s={s} />
          <AskBox s={s} gold={s.setupDone} />
          <TrialCard />
        </div>
      </div>
    </div>
  );
}

/** Phones only (desktop shows this in the sidebar). Framed around keeping what they built, not a hard sell. */
function TrialCard() {
  return (
    <section aria-label="Your trial" className={cn(panel, "p-5 lg:hidden")}>
      <p className="font-semibold">Free trial: 14 days left</p>
      <p className="mt-1 text-sm text-muted">Choose a plan before it ends to keep your records, reminders and area reports going.</p>
      <Link href="/plans" className={cn(btnOutline("md"), "mt-3 w-full")}>
        See plans
      </Link>
    </section>
  );
}

function Kpi({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={cn(panel, "min-w-0 border-l-4 border-l-gold p-4 sm:p-5")}>
      <p className="text-[13px] font-semibold text-muted sm:text-sm">{label}</p>
      <p className="mt-1 truncate text-[1.3rem] font-bold leading-tight tracking-tight tabular-nums sm:text-[1.75rem]">{value}</p>
      <p className="mt-1 truncate text-sm text-muted" title={note}>
        {note}
      </p>
    </div>
  );
}

/** Every item opens the matching setup step, so answers can be changed later (staging's checklist wasn't clickable). */
export function checklistItems(s: AppState) {
  return [
    { label: "Add your property", done: !!s.property, step: 3 },
    { label: "Build your profile", done: !!s.profile.name, step: 4 },
    { label: "Invite your accountant", done: s.accountant.invited, step: 5 },
    { label: "Add documents or photos", done: s.documents.length + s.photos.length > 0, step: 6 },
    { label: "Turn on area intelligence", done: s.intelligence.on, step: 8 },
    { label: "Connect an account", done: s.connected.length > 0, step: 7 },
  ];
}

function Checklist({ s }: { s: AppState }) {
  const items = checklistItems(s);
  const done = items.filter((i) => i.done).length;
  if (s.checklistHidden || done === items.length) return null;
  return (
    <section aria-labelledby="gs-h" className={cn(panel, "p-5")}>
      <div className="flex items-baseline justify-between">
        <h2 id="gs-h" className="text-xl">
          Get more from Propsights
        </h2>
        <button type="button" className="text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline" onClick={() => update({ checklistHidden: true })}>
          Hide
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">
        {done} of {items.length} done. All optional.
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper" aria-hidden="true">
        <div className="h-full rounded-full bg-success" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ul className="mt-4 space-y-1">
        {items.map((i) => (
          <li key={i.label}>
            <Link href={`/onboarding/${i.step}`} className={cn("flex items-center gap-3 rounded-lg px-2 py-2 text-[15px] hover:bg-card", focusRing)}>
              {i.done ? <Check aria-hidden="true" className="size-4 text-success-text" strokeWidth={3} /> : <Circle aria-hidden="true" className="size-4 text-rule" />}
              <span className={cn("flex-1", i.done && "text-muted")}>{i.label}</span>
              <span className="text-xs font-semibold text-gold-text">{i.done ? "Edit" : "Start"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const suggestions = ["What needs my attention this week?", "When is my next renewal?", "Summarise my property"];

/** Demo answers built from the user's own records, never invented figures. */
function answer(q: string, s: AppState) {
  const p = s.property;
  const lower = q.toLowerCase();
  if (lower.includes("renewal")) {
    const c = [...s.compliance].filter((x) => x.renews).sort((a, b) => a.renews.localeCompare(b.renews))[0];
    return c ? `Your next renewal is "${c.title}" (${c.kind}) on ${formatDate(c.renews)}.` : "You haven't recorded any renewals yet. Add a safety check to get reminders.";
  }
  if (lower.includes("summar")) {
    if (!p) return "Add a property first and I'll summarise it for you.";
    return `${addressLine(p)} is a ${p.beds}-bed ${p.type.toLowerCase()}. You've added ${s.documents.length} document(s), ${s.photos.length} photo(s), ${s.tasks.length} task(s), ${s.issues.length} repair(s) and ${s.compliance.length} safety check(s).`;
  }
  const items = attentionItems(s);
  if (!items.length) return "Nothing is waiting on you right now.";
  return "Here's what needs you: " + items.map((i) => `${i.title} (${i.kind.toLowerCase()}${i.date ? `, ${i.meta.charAt(0).toLowerCase() + i.meta.slice(1)}` : ""})`).join("; ") + ".";
}

function AskBox({ s, gold }: { s: AppState; gold: boolean }) {
  const [q, setQ] = useState("");
  const [a, setA] = useState<{ q: string; text: string } | null>(null);
  const ask = (text: string) => {
    if (!text.trim()) return;
    setA({ q: text.trim(), text: answer(text, s) });
    setQ("");
  };
  return (
    <section aria-labelledby="ask-h" className={cn(panel, "p-5")}>
      <h2 id="ask-h" className="flex items-center gap-2 text-xl">
        <Sparkles aria-hidden="true" className="size-5 text-gold-text" /> Ask Propsights
      </h2>
      <p className="mt-1 text-sm text-muted">Answers come from your own property records.</p>
      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <label htmlFor="ask" className="sr-only">
          Your question
        </label>
        <textarea id="ask" rows={2} className={cn(textarea, "min-h-0")} placeholder="Ask about your property…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className={cn(gold ? btnGold("sm") : btnInk("sm"), "mt-2 w-full")}>
          Ask
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {suggestions.map((t) => (
          <button key={t} type="button" onClick={() => ask(t)} className={cn("rounded-full border border-line bg-white px-3 py-1.5 text-left text-xs font-medium text-body hover:border-rule", focusRing)}>
            {t}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {a ? (
          <div className="mt-4 rounded-[var(--radius)] bg-card p-4">
            <p className="text-xs font-semibold text-muted">You asked: {a.q}</p>
            <p className="mt-1.5 text-[15px] leading-relaxed">{a.text}</p>
            <p className="mt-2">
              <Chip tone="gold">From your records</Chip>
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

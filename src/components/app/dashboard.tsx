"use client";

import Link from "next/link";
import { Bell, Check, ChevronRight, ListTodo, PlusCircle, ShieldCheck, Wrench } from "lucide-react";
import { allProperties, firstName, formatMoney, getProperty, update, useApp, type AppState } from "@/lib/app-store";
import { attentionItems } from "@/lib/attention";
import { daysUntil, monthly, propertyStatus, valueOf } from "@/lib/figures";
import { sectionHref, setupSteps } from "@/lib/nav";
import { btnGold, btnOutline, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "./app-shell";
import { Badge, EmptyChart, Kpi, SectionTitle, Sparkline, card, moreLink, type Tone } from "./kit";
import { DashboardSkeleton } from "./skeletons";
import { tidy } from "./steps/report-personal";
import { WelcomeDialog } from "./welcome-dialog";

/*
 * Dashboard (owner, 30 Dec 2026): staging's layout, kept simple. Every idea has one home:
 *   - how you're doing  → staging's four numbers and the income line
 *   - your properties   → one list with Add property
 *   - what to do next   → "Getting started" (gone once everything is done)
 *   - what needs you    → "Needs your attention" (tasks, repairs and renewals together, soonest first)
 * The AI is the chat bot (bottom right); the trial is the strip under the header.
 */

export function Dashboard() {
  const s = useApp();
  return (
    <>
      <AppShell title="Dashboard" skeleton={<DashboardSkeleton />}>
        {(st) => <DashboardBody s={st} />}
      </AppShell>
      {/* Outside the shell, so the film and the invite keep their own look. */}
      {s?.session && s.reportSeen && s.intro !== "done" ? <WelcomeDialog s={s} /> : null}
    </>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Share of safety checks that aren't past their renewal date (staging's compliance score). */
function compliance(s: AppState): { value: string; note: string; tone: Tone } {
  const total = s.compliance.length;
  if (!total) return { value: "–", note: "No checks recorded yet", tone: "muted" };
  const overdue = s.compliance.filter((c) => c.renews && daysUntil(c.renews) < 0).length;
  return { value: `${Math.round(((total - overdue) / total) * 100)}%`, note: overdue ? `${overdue} overdue` : "Everything up to date", tone: overdue ? "danger" : "good" };
}

function DashboardBody({ s }: { s: AppState }) {
  const props = allProperties(s);
  const items = attentionItems(s);
  const country = props[0]?.country ?? "AU";
  const money = (n: number) => formatMoney(n, country);
  const months = monthly(s.transactions, 6);
  const average = Math.round(months.reduce((n, m) => n + m.net, 0) / months.length);
  const hasMoney = s.transactions.length > 0;
  const repairs = s.issues.length;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="pb-1">
        <p className="font-display text-3xl leading-tight tracking-tight">
          {greeting()}, {tidy(firstName(s))}.
        </p>
        <p className="mt-1 text-sm text-muted">{items.length ? `${items.length} ${items.length === 1 ? "thing needs" : "things need"} your attention.` : "Nothing needs you right now."}</p>
      </div>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi big label="Portfolio value" value={props.length ? money(props.reduce((n, p) => n + valueOf(p), 0)) : "–"} note={props.length ? `${props.length} ${props.length === 1 ? "property" : "properties"}, estimated` : "Add a property"} />
        <Kpi big label="Net monthly income" value={hasMoney ? money(average) : "–"} note={hasMoney ? "6-month average" : "Add your first income"} tone={hasMoney ? (average >= 0 ? "good" : "danger") : "muted"} />
        <Kpi big label="Compliance score" {...compliance(s)} />
        <Kpi big label="Open maintenance" value={String(repairs)} note={repairs ? "Awaiting action" : "Nothing outstanding"} tone={repairs ? "gold" : "muted"} />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="Net income and properties" className={cn(card, "max-lg:order-last")}>
          <p className="text-xs text-muted">Net income · last 6 months</p>
          <p className="mt-1 font-display text-2xl">{hasMoney ? money(months.reduce((n, m) => n + m.net, 0)) : "–"}</p>
          <div className="mt-4 h-40">
            {hasMoney ? <Sparkline data={months.map((m) => m.net)} label={`Net income by month: ${months.map((m) => `${m.label} ${money(m.net)}`).join(", ")}`} /> : <EmptyChart label="Your income trend shows here once you add income." />}
          </div>
          {hasMoney ? (
            <div aria-hidden="true" className="mt-2 flex justify-between text-[11px] text-muted">
              {months.map((m) => (
                <span key={m.key}>{m.label}</span>
              ))}
            </div>
          ) : null}

          <h2 className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Properties</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {props.map((p) => {
              const status = propertyStatus(s, p.id);
              return (
                <li key={p.id}>
                  <Link href={sectionHref(p.id, "overview")} className={cn("flex items-center gap-3 px-4 py-3 hover:bg-card", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{tidy(p.street)}</span>
                      <span className="block truncate text-xs text-muted">
                        {tidy(p.suburb)} {p.state} · {formatMoney(valueOf(p), p.country)}
                      </span>
                    </span>
                    <Badge tone={status === "Leased" ? "good" : "gold"}>{status}</Badge>
                    <ChevronRight aria-hidden="true" className="size-4 text-muted" />
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/properties/new" className={cn("flex items-center gap-2 px-4 py-3 text-sm font-medium text-gold-text hover:bg-card", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}>
                <PlusCircle aria-hidden="true" className="size-4" /> Add {props.length ? "a" : "your first"} property
              </Link>
            </li>
          </ul>
        </section>

        <div className="space-y-4 sm:space-y-5">
          <GettingStarted s={s} />
          <Attention s={s} />
        </div>
      </div>
    </div>
  );
}

/** Staging's checklist: three steps, with one button for the next one. */
function GettingStarted({ s }: { s: AppState }) {
  const list = setupSteps(s);
  const next = list.findIndex((x) => !x.done);
  if (next < 0) return null;
  const done = list.filter((x) => x.done).length;
  return (
    <section aria-labelledby="start-h" className={card}>
      <div className="flex items-center gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center text-[11px] font-semibold tabular-nums">
          <svg aria-hidden="true" viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="3.5">
            <circle cx="18" cy="18" r="16" stroke="var(--paper)" />
            <circle cx="18" cy="18" r="16" stroke="var(--gold)" strokeLinecap="round" pathLength={list.length} strokeDasharray={`${done} ${list.length}`} opacity={done ? 1 : 0} />
          </svg>
          {done}/{list.length}
        </span>
        <h2 id="start-h" className="text-sm font-semibold">
          Getting started
        </h2>
      </div>
      <ol className="mt-4 space-y-3">
        {list.map((x, i) => (
          <li key={x.label} className="flex gap-2.5">
            <span aria-hidden="true" className={cn("mt-px flex size-4.5 shrink-0 items-center justify-center rounded-full border", x.done ? "border-gold bg-gold text-white" : i === next ? "border-gold" : "border-rule")}>
              {x.done ? <Check className="size-3" strokeWidth={3} /> : null}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-sm leading-snug", i === next ? "font-medium" : "text-muted")}>
                {x.label}
                {x.done ? <span className="sr-only"> (done)</span> : null}
              </span>
              {i === next ? <span className="mt-0.5 block text-xs text-muted">{x.text}</span> : null}
            </span>
          </li>
        ))}
      </ol>
      <Link href={list[next].href} className={cn(btnGold("md"), "mt-4 w-full")}>
        {list[next].button}
      </Link>
    </section>
  );
}

const kindIcon = { Task: ListTodo, Repair: Wrench, "Safety check": ShieldCheck };

function Attention({ s }: { s: AppState }) {
  const items = attentionItems(s);
  const many = allProperties(s).length > 1;
  return (
    <section aria-label="Needs your attention" className={cn(panel, "overflow-hidden")}>
      <div className="px-5 pt-4">
        <SectionTitle
          icon={Bell}
          title="Needs your attention"
          right={
            <Link href="/alerts" className={moreLink}>
              View all <ChevronRight aria-hidden="true" className="size-3" />
            </Link>
          }
        />
      </div>
      {items.length ? (
        <ul className="mt-1 divide-y divide-line px-5 pb-2">
          {items.slice(0, 5).map((i) => {
            const Icon = kindIcon[i.kind];
            const prop = many ? getProperty(s, i.propertyId) : null;
            return (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-peach text-gold-text">
                  <Icon aria-hidden="true" className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{i.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {i.meta}
                    {prop ? ` · ${tidy(prop.street)}` : ""}
                  </span>
                </span>
                {i.taskId ? (
                  <button type="button" className={btnOutline("sm")} onClick={() => update((st) => ({ tasks: st.tasks.map((t) => (t.id === i.taskId ? { ...t, done: true } : t)) }))}>
                    Done<span className="sr-only">: {i.title}</span>
                  </button>
                ) : (
                  <Link href={sectionHref(i.propertyId, i.kind === "Repair" ? "maintenance" : "compliance")} aria-label={`Open ${i.title}`} className={cn("flex size-10 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-ink sm:size-8", focusRing)}>
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 pb-5 pt-2 text-xs text-muted">You&apos;re up to date. New tasks, repairs and renewals show here.</p>
      )}
    </section>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, CalendarRange, Check, ChevronRight, ListTodo, PlusCircle, ShieldCheck, Wrench } from "lucide-react";
import { activeRecords, allProperties, firstName, formatMoney, getProperty, ofProperty, update, useApp, type AppState } from "@/lib/app-store";
import { attentionItems } from "@/lib/attention";
import { daysUntil, monthly, propertyStatus, valueOf } from "@/lib/figures";
import { iconOf } from "@/lib/icons";
import { sectionHref, setupSteps } from "@/lib/nav";
import { btnGold, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "./app-shell";
import { HomeArt } from "./home-art";
import { Badge, EmptyChart, FilterSelect, IconTile, MiniBars, Sparkline, Tabs, card, moreLink, toneText, type Tone } from "./kit";
import { DashboardSkeleton } from "./skeletons";
import { tidy } from "./steps/report-personal";
import { WelcomeDialog } from "./welcome-dialog";

/*
 * Dashboard (owner, 30 Dec 2026: "too busy", so one idea per card and nothing said twice):
 *   - hello and four numbers → one card
 *   - what needs you         → the next four, soonest first (filters live on the Alerts page)
 *   - how you're doing       → money in and out
 *   - your properties        → a short list (filters live on the Properties page)
 *   - finish setting up      → gone once everything is done
 * The AI is the chat button (bottom right).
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

type Flow = "net" | "income" | "expenses";
const FLOWS = [
  { id: "net", label: "Net" },
  { id: "income", label: "Income" },
  { id: "expenses", label: "Expenses" },
] as const;
const PERIODS = { "Last 6 months": 6, "Last 3 months": 3, "Last 12 months": 12 } as const;
const ALL_HOMES = "All properties";
const [DEFAULT_PERIOD, ...OTHER_PERIODS] = Object.keys(PERIODS) as (keyof typeof PERIODS)[];

function DashboardBody({ s: state }: { s: AppState }) {
  const s = activeRecords(state);
  const props = allProperties(s);
  const items = attentionItems(s);
  const country = props[0]?.country ?? "AU";
  const money = (n: number) => formatMoney(n, country);
  const months = monthly(s.transactions, 6);
  const average = Math.round(months.reduce((n, m) => n + m.net, 0) / months.length);
  const hasMoney = s.transactions.length > 0;
  const repairs = s.issues.length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <section aria-label="Your portfolio" className={cn(panel, "overflow-hidden")}>
        <div className="flex items-end justify-between gap-4 pl-5 sm:pl-7">
          <div className="min-w-0 self-center py-6">
            <h2 className="text-[1.625rem] font-medium leading-tight sm:text-4xl">
              {greeting()}, {tidy(firstName(s))}
            </h2>
            <p className="mt-1.5 text-sm text-body sm:text-base">{items.length ? `${items.length} ${items.length === 1 ? "thing needs" : "things need"} your attention.` : "Nothing needs you right now."}</p>
          </div>
          <HomeArt className="-mb-1 mt-3 h-20 w-auto shrink-0 sm:mr-6 sm:h-28" />
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line lg:grid-cols-4">
          <Figure label="Portfolio value" value={props.length ? money(props.reduce((n, p) => n + valueOf(p), 0)) : "–"} note={props.length ? `${props.length} ${props.length === 1 ? "property" : "properties"}, estimated` : "Add a property"} />
          <Figure label="Net monthly income" value={hasMoney ? money(average) : "–"} note={hasMoney ? "6-month average" : "Add your first income"} tone={hasMoney && average < 0 ? "danger" : "muted"} />
          <Figure label="Compliance score" {...compliance(s)} />
          <Figure label="Open maintenance" value={String(repairs)} note={repairs ? "Awaiting action" : "Nothing outstanding"} />
        </dl>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-5 max-lg:order-last sm:space-y-6">
          <CashFlow s={s} />
          <Properties s={s} />
        </div>
        <div className="space-y-5 sm:space-y-6">
          <Attention s={s} items={items} />
          <GettingStarted s={state} />
        </div>
      </div>
    </div>
  );
}

function Figure({ label, value, note, tone = "muted" }: { label: string; value: string; note: string; tone?: Tone }) {
  return (
    <div className="min-w-0 bg-white px-5 py-4 sm:px-7 sm:py-5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-1 truncate font-display text-[1.375rem] leading-tight sm:text-[1.75rem]" title={value}>
        {value}
      </dd>
      <dd className={cn("mt-1 text-xs", toneText[tone])}>{note}</dd>
    </div>
  );
}

/** Money in and out: pick what to see, for how long and, with several homes, for which one. */
function CashFlow({ s }: { s: AppState }) {
  const [flow, setFlow] = useState<Flow>("net");
  const [period, setPeriod] = useState<string>(DEFAULT_PERIOD);
  const [where, setWhere] = useState(ALL_HOMES);
  const props = allProperties(s);
  const home = props.find((p) => tidy(p.street) === where);
  const money = (n: number) => formatMoney(n, (home ?? props[0])?.country ?? "AU");
  const txns = home ? ofProperty(s.transactions, home.id) : s.transactions;
  const months = monthly(txns, PERIODS[period as keyof typeof PERIODS]);
  const total = months.reduce((n, m) => n + m[flow], 0);
  const name = { net: "Net income", income: "Income", expenses: "Expenses" }[flow];

  return (
    <section aria-label="Money in and out" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <h3 className="text-xl font-medium">Money in and out</h3>
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          {props.length > 1 ? <FilterSelect label="Property" icon={Building2} value={where} any={ALL_HOMES} options={props.map((p) => tidy(p.street))} onChange={setWhere} /> : null}
          <FilterSelect label="Period" icon={CalendarRange} value={period} any={DEFAULT_PERIOD} options={OTHER_PERIODS} onChange={setPeriod} />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted">{name}</p>
          <p className="mt-0.5 font-display text-3xl leading-tight">{txns.length ? money(total) : "–"}</p>
        </div>
        <Tabs label="Show" value={flow} options={FLOWS} onChange={setFlow} />
      </div>
      {!txns.length ? (
        <div className="mt-5 h-40">
          <EmptyChart label="Your income trend shows here once you add income." />
        </div>
      ) : flow === "net" ? (
        <>
          <div className="mt-6 h-40">
            <Sparkline data={months.map((m) => m.net)} points={months.map((m) => ({ name: m.label, text: money(m.net) }))} label={`Net income by month: ${months.map((m) => `${m.label} ${money(m.net)}`).join(", ")}`} />
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between text-[11px] text-muted">
            {months.map((m, i) => (
              <span key={m.key} className={cn(months.length > 8 && i % 2 === 0 && "max-sm:hidden")}>
                {m.label}
              </span>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-10">
          <MiniBars className="h-36" tone={flow === "income" ? "gold" : "ink"} format={money} data={months.map((m) => ({ label: m.label, value: m[flow] }))} />
        </div>
      )}
    </section>
  );
}
/** The dashboard lists this many homes; the rest are one click away. */
const HOMES_SHOWN = 4;

function Properties({ s }: { s: AppState }) {
  const props = allProperties(s);
  return (
    <section aria-label="Properties" className={cn(panel, "overflow-hidden")}>
      <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
        <h3 className="text-xl font-medium">Properties</h3>
        <Link href="/properties" className={moreLink}>
          View all <ChevronRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
      <ul className="divide-y divide-line border-t border-line">
        {props.slice(0, HOMES_SHOWN).map((p) => {
          const st = propertyStatus(s, p.id);
          return (
            <li key={p.id}>
              <Link href={sectionHref(p.id, "overview")} className={cn("flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-card sm:px-6", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}>
                <IconTile icon={iconOf(p.type, Building2)} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{tidy(p.street)}</span>
                  <span className="block truncate text-xs text-muted">
                    {tidy(p.suburb)} {p.state}, {formatMoney(valueOf(p), p.country)}
                  </span>
                </span>
                <Badge tone={st === "Leased" ? "good" : "gold"}>{st}</Badge>
                <ChevronRight aria-hidden="true" className="size-4 text-muted" />
              </Link>
            </li>
          );
        })}
        <li>
          <Link href="/properties/new" className={cn("flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-gold-text transition-colors hover:bg-card sm:px-6", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}>
            <PlusCircle aria-hidden="true" className="size-4" /> Add {props.length ? "a" : "your first"} property
          </Link>
        </li>
      </ul>
    </section>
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
            <circle cx="18" cy="18" r="16" stroke="var(--sand)" />
            <circle cx="18" cy="18" r="16" stroke="var(--gold)" strokeLinecap="round" pathLength={list.length} strokeDasharray={`${done} ${list.length}`} opacity={done ? 1 : 0} />
          </svg>
          {done}/{list.length}
        </span>
        <h2 id="start-h" className="text-lg font-medium">
          Getting started
        </h2>
      </div>
      <ol className="mt-4 space-y-3">
        {list.map((x, i) => (
          <li key={x.label} className="flex gap-2.5">
            <span aria-hidden="true" className={cn("mt-px flex size-4.5 shrink-0 items-center justify-center rounded-full border", x.done ? "border-gold bg-gold text-ink" : i === next ? "border-gold" : "border-rule")}>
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
        {list[next].button} <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
      </Link>
    </section>
  );
}

const kindIcon = { Task: ListTodo, Repair: Wrench, "Safety check": ShieldCheck };

function Attention({ s, items }: { s: AppState; items: ReturnType<typeof attentionItems> }) {
  const many = allProperties(s).length > 1;
  return (
    <section aria-label="Needs your attention" className={cn(panel, "px-5 pb-2 pt-5")}>
      <div className="flex items-center justify-between gap-3 pb-2">
        <h3 className="text-xl font-medium">Needs your attention</h3>
        {items.length ? (
          <Link href="/alerts" className={moreLink}>
            View all <ChevronRight aria-hidden="true" className="size-3.5" />
          </Link>
        ) : null}
      </div>
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.slice(0, 4).map((i) => {
            const prop = many ? getProperty(s, i.propertyId) : null;
            const Icon = kindIcon[i.kind];
            return (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <Icon aria-hidden="true" className="size-[18px] shrink-0 text-gold-text" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{i.title}</span>
                  <span className="block truncate text-xs text-muted">{[i.meta, prop ? tidy(prop.street) : ""].filter(Boolean).join(", ")}</span>
                </span>
                {i.taskId ? (
                  <button type="button" title="Mark as done" aria-label={`Mark as done: ${i.title}`} className={rowButton} onClick={() => update((st) => ({ tasks: st.tasks.map((t) => (t.id === i.taskId ? { ...t, done: true } : t)) }))}>
                    <Check aria-hidden="true" className="size-4" />
                  </button>
                ) : (
                  <Link href={sectionHref(i.propertyId, i.kind === "Repair" ? "maintenance" : "compliance")} aria-label={`Open ${i.title}`} className={cn(rowButton, "border-transparent")}>
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="pb-4 text-sm text-muted">You&apos;re up to date. New tasks, repairs and renewals show here.</p>
      )}
    </section>
  );
}

const rowButton = cn("flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-gold hover:bg-peach hover:text-gold-text sm:size-8", focusRing);

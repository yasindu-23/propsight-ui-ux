"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, ArrowDownLeft, ArrowUpRight, BarChart3, Bath, BedDouble, Bell, CalendarClock, Car, ChartLine, ChevronRight, CircleHelp, DollarSign, KeyRound, ListTodo, Mail, MapPin, Pencil, Send, ShieldCheck, Sparkles, Tag, Trash2, UserRound, Wallet, Wrench, X, type LucideIcon } from "lucide-react";
import { sampleThreads } from "@/content/dummy-data";
import { intentions, sampleReport } from "@/content/onboarding";
import { MAIN_PROPERTY, formatMoney, hasSamples, ofProperty, removeProperty, saveProperty, allProperties, setArchived } from "@/lib/app-store";
import { attentionItems } from "@/lib/attention";
import { byCategory, daysUntil, monthly, propertyStatus, valueOf, valueTrend, weeklyRent } from "@/lib/figures";
import { iconOf } from "@/lib/icons";
import { sectionHref } from "@/lib/nav";
import { btnGold, btnInk, btnOutline, cn, focusRing, input, panel } from "@/lib/ui";
import { HomeArt } from "../../home-art";
import { Badge, EmptyChart, FilterSelect, IconTile, Kpi, MiniBars, SectionTitle, Sparkline, card, inset, moreLink, toneText, type Tone } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { PropertyForm } from "../property-form";
import type { SectionProps } from "./shared";

const kindIcon = { Task: ListTodo, Repair: Wrench, "Safety check": ShieldCheck };

/** "Due in 11 days", "Due today", "3 days overdue". */
function dueText(date: string) {
  if (!date) return "No date set";
  const d = daysUntil(date);
  return d < 0 ? `${-d} ${d === -1 ? "day" : "days"} overdue` : d === 0 ? "Due today" : `Due in ${d} ${d === 1 ? "day" : "days"}`;
}
const dueTone = (date: string): Tone => (!date ? "muted" : daysUntil(date) < 0 ? "danger" : daysUntil(date) <= 14 ? "gold" : "muted");

const PERIODS = ["Last 12 months", "Last 6 months", "Last 3 months"] as const;

/** Staging's property overview: who and where, four numbers, money, what's due, the area, messages, value, AI. */
export function Overview({ s, p, pid }: SectionProps) {
  const [period, setPeriod] = useState<string>(PERIODS[0]);
  const money = (n: number) => formatMoney(n, p.country);
  const txns = ofProperty(s.transactions, pid);
  const months = monthly(txns, parseInt(period.replace(/\D/g, ""), 10));
  const income = months.reduce((n, m) => n + m.income, 0);
  const expenses = months.reduce((n, m) => n + m.expenses, 0);
  const cats = byCategory(txns.filter((t) => t.kind === "expense" && t.date >= months[0].key)).slice(0, 4);
  const rent = weeklyRent(s, pid);
  const status = propertyStatus(s, pid);
  const lease = ofProperty(s.tenants, pid).find((t) => t.status === "Current");
  const due = attentionItems(s).filter((i) => i.propertyId === pid);
  const tasks = ofProperty(s.tasks, pid).filter((t) => !t.done);
  const checks = ofProperty(s.compliance, pid);
  const overdue = checks.filter((c) => c.renews && daysUntil(c.renews) < 0).length;
  const repairs = ofProperty(s.issues, pid).length;
  const suburb = tidy(p.suburb);
  const report = sampleReport(suburb, p.country);
  const trend = valueTrend(p);
  const threads = hasSamples(s) ? sampleThreads(tidy(p.street)) : [];
  const more = (href: string, label: string) => (
    <Link href={href} className={moreLink}>
      View more<span className="sr-only">: {label}</span> <ChevronRight aria-hidden="true" className="size-3" />
    </Link>
  );

  return (
    <div className="grid grid-cols-12 gap-4 sm:gap-5 *:col-span-12">
      <HeaderCard s={s} p={p} pid={pid} />

      <div className="flex items-center justify-between gap-3">
        <h2 className="grow text-xl font-medium">At a glance</h2>
        <FilterSelect label="Period" icon={CalendarClock} value={period} any={PERIODS[0]} options={PERIODS.slice(1)} onChange={setPeriod} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi feature icon={Tag} label="Estimated value" value={money(valueOf(p))} note={p.value ? `Your estimate ${money(p.value)}` : "Based on homes nearby"} />
        <Kpi icon={KeyRound} label="Weekly rent" value={rent ? money(rent) : "–"} note={rent ? "From the current lease" : "Add a tenant"} />
        <Kpi icon={Wallet} label="Net total" value={txns.length ? money(income - expenses) : "–"} note={txns.length ? period : "Add income"} tone={txns.length && income < expenses ? "danger" : "muted"} />
        <Kpi icon={UserRound} label="Status" value={status} note={lease?.ends ? (daysUntil(lease.ends) >= 0 ? `Lease ends in ${daysUntil(lease.ends)} days` : "Lease has ended") : "No current lease"} />
      </div>

      <section aria-label="Income trend" className={cn(card, "lg:col-span-6")}>
        <SectionTitle icon={ArrowDownLeft} title="Income" />
        <p className="mt-3 font-display text-3xl">{txns.length ? money(income) : "–"}</p>
        <div className="mt-8">{txns.length ? <MiniBars tone="gold" format={money} data={months.map((m) => ({ label: m.label, value: m.income }))} /> : <EmptyChart label="Income shows here once you add it." />}</div>
      </section>
      <section aria-label="Expense trend" className={cn(card, "lg:col-span-6")}>
        <SectionTitle icon={ArrowUpRight} title="Expenses" />
        <p className="mt-3 font-display text-3xl">{txns.length ? money(expenses) : "–"}</p>
        <div className="mt-8">{txns.length ? <MiniBars tone="ink" format={money} data={months.map((m) => ({ label: m.label, value: m.expenses }))} /> : <EmptyChart label="Expenses show here once you add them." />}</div>
      </section>

      <section aria-label="Expense categories" className={card}>
        <SectionTitle icon={DollarSign} title="Expense categories" right={more(sectionHref(pid, "financials"), "financials")} />
        {cats.length ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {cats.map((c) => (
              <li key={c.label} className={cn(inset, "p-4")}>
                <IconTile icon={iconOf(c.label, DollarSign)} />
                <p className="mt-3 text-[13px] text-muted">{c.label}</p>
                <p className="mt-0.5 font-display text-xl">{money(c.total)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">No expenses recorded for this property yet.</p>
        )}
      </section>

      <section aria-label="Reminders and alerts" className={cn(card, "lg:col-span-6")}>
        <SectionTitle icon={Bell} title="Reminders & alerts" right={more("/alerts", "alerts")} />
        {due.length ? (
          <ul className="mt-2 divide-y divide-line">
            {due.slice(0, 4).map((r) => {
              return (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <IconTile icon={kindIcon[r.kind]} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{r.title}</span>
                    <span className={cn("block text-xs", toneText[dueTone(r.date)])}>{dueText(r.date)}</span>
                  </span>
                  <Badge>{r.kind}</Badge>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">Nothing due. Tasks, repairs and renewals show up here.</p>
        )}
      </section>

      <section aria-label="Tasks" className={cn(card, "lg:col-span-6")}>
        <SectionTitle icon={ListTodo} title={`Tasks (${tasks.length})`} right={more("/tasks", "tasks")} />
        {tasks.length ? (
          <ul className="mt-3 space-y-2">
            {tasks.slice(0, 4).map((t) => (
              <li key={t.id} className={cn(inset, "flex items-center gap-3 p-2.5")}>
                <IconTile icon={iconOf(t.category)} />
                <span className="min-w-0 flex-1 truncate text-sm">{t.title}</span>
                <Badge>{t.category}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">No open tasks for this property.</p>
        )}
      </section>

      <section aria-label="Compliance and maintenance" className={cn(card, "lg:col-span-5")}>
        <SectionTitle icon={ShieldCheck} title="Compliance & maintenance" />
        <div className="mt-3 space-y-2">
          <StatusRow icon={ShieldCheck} href={sectionHref(pid, "compliance")} label="Compliance records" value={String(checks.length)} note={!checks.length ? "None on file yet" : overdue ? `${overdue} overdue` : "All up to date"} tone={!checks.length ? "muted" : overdue ? "danger" : "good"} />
          <StatusRow icon={Wrench} href={sectionHref(pid, "maintenance")} label="Open maintenance" value={String(repairs)} note={repairs ? "Awaiting action" : "Nothing outstanding"} tone={repairs ? "gold" : "muted"} />
        </div>
      </section>

      <section aria-label="Suburb insights" className={cn(card, "lg:col-span-7")}>
        <SectionTitle icon={BarChart3} title="Suburb insights" right={<span className="flex items-center gap-1 text-xs text-muted"><MapPin aria-hidden="true" className="size-3.5" /> {suburb} {p.state}</span>} />
        <p className="mt-3 text-sm leading-relaxed">{report.insights[0].text}</p>
        <Link href={sectionHref(pid, "area")} className={cn(moreLink, "mt-3")}>
          View full report <ChevronRight aria-hidden="true" className="size-3" />
        </Link>
      </section>

      <section aria-label="Latest messages" className={card}>
        <SectionTitle icon={Mail} title="Latest messages" right={more("/messages", "messages")} />
        {threads.length ? (
          <ul className="mt-2 divide-y divide-line">
            {threads.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <IconTile icon={UserRound} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {t.name} <Badge>{t.topic}</Badge>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{t.text}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">No conversations for this property yet.</p>
        )}
      </section>

      <section aria-label="Estimated value trend" className={cn(card, "lg:col-span-8")}>
        <SectionTitle icon={ChartLine} title="Estimated value" right={<span className="text-xs text-muted">Last 12 months</span>} />
        <p className="mt-3 font-display text-3xl">{money(valueOf(p))}</p>
        <div className="mt-4 h-40">
          <Sparkline data={trend} points={monthly([], 12).map((m, i) => ({ name: m.label, text: money(trend[i]) }))} label={`Estimated value went from ${money(trend[0])} to ${money(trend[trend.length - 1])} in 12 months`} />
        </div>
        <p className="mt-2 text-[11px] text-muted">Demo estimate, not a valuation.</p>
      </section>

      <AskCard street={tidy(p.street)} />
    </div>
  );
}

function StatusRow({ icon, href, label, value, note, tone }: { icon: LucideIcon; href: string; label: string; value: string; note: string; tone: Tone }) {
  return (
    <Link href={href} className={cn(inset, "flex items-center gap-3 p-3 transition-colors hover:border-gold", focusRing)}>
      <IconTile icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm">{label}</span>
        <span className="block text-xs text-muted">{note}</span>
      </span>
      <span className={cn("font-display text-xl", toneText[tone])}>{value}</span>
    </Link>
  );
}

/** Staging's Propsights AI card: two ready questions, or their own words. */
function AskCard({ street }: { street: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const ask = (text: string) => router.push(`/assistant?ask=${encodeURIComponent(text)}`);
  return (
    <section aria-label="Propsights AI" className={cn(card, "flex flex-col lg:col-span-4")}>
      <SectionTitle icon={Sparkles} title="Propsights AI" />
      <p className="mt-1 text-xs text-muted">Ask about {street}.</p>
      <div className="mt-3 space-y-2">
        {["What needs my attention this week?", "When is my next renewal?"].map((t) => (
          <button key={t} type="button" onClick={() => ask(t)} className={cn(inset, "flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] transition-colors hover:border-gold", focusRing)}>
            <CircleHelp aria-hidden="true" className="size-4 shrink-0 text-gold-text" /> {t}
          </button>
        ))}
      </div>
      <form
        className="mt-auto flex gap-2 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) ask(q.trim());
        }}
      >
        <input aria-label="Your question" className={input} placeholder="Ask a question" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className={btnGold("md")}>
          <Send aria-hidden="true" className="size-4" /> Ask
        </button>
      </form>
    </section>
  );
}

function HeaderCard({ s, p, pid }: SectionProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const intention = intentions.find((i) => i.id === s.intention)?.title;
  const facts: { text: string; icon: LucideIcon }[] = [
    { text: p.type, icon: iconOf(p.type) },
    { text: `${p.beds} bed`, icon: BedDouble },
    { text: `${p.baths} bath`, icon: Bath },
    { text: `${p.cars} car`, icon: Car },
    ...(intention ? [{ text: intention, icon: UserRound }] : []),
  ];
  const photo = ofProperty(s.photos, pid).find((x) => x.src && !x.sample)?.src;

  if (editing)
    return (
      <section aria-label="Edit property details" className={card}>
        <h2 className="text-2xl font-medium">Edit property details</h2>
        <div className="mt-4 max-w-2xl">
          <PropertyForm
            initial={p}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSave={(np) => {
              saveProperty(pid, np);
              setEditing(false);
            }}
          />
        </div>
        {!s.archived.includes(pid) && allProperties(s).length > 1 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-sm text-muted">Sold it, or not using it? Archive it to keep its records without counting it.</p>
            <button
              type="button"
              className={btnOutline("sm")}
              onClick={() => {
                setArchived(pid, true);
                router.push("/properties");
              }}
            >
              <Archive aria-hidden="true" className="size-3.5" /> Archive property
            </button>
          </div>
        ) : null}
        {pid !== MAIN_PROPERTY ? (
          <div className="mt-5 border-t border-line pt-4">
            {removing ? (
              <div role="alertdialog" aria-label="Remove this property?" className="flex flex-wrap items-center gap-2 rounded-lg bg-danger-soft px-3 py-2">
                <span className="mr-auto text-sm font-medium">Remove this property and its records?</span>
                <button
                  type="button"
                  className={btnInk("sm")}
                  onClick={() => {
                    removeProperty(pid);
                    router.push("/properties");
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-3.5" /> Yes, remove
                </button>
                <button type="button" className={btnOutline("sm")} onClick={() => setRemoving(false)}>
                  <X aria-hidden="true" className="size-3.5" /> Cancel
                </button>
              </div>
            ) : (
              <button type="button" className={cn("flex items-center gap-1.5 rounded-sm text-xs font-medium text-danger hover:underline", focusRing)} onClick={() => setRemoving(true)}>
                <Trash2 aria-hidden="true" className="size-3.5" /> Remove this property
              </button>
            )}
          </div>
        ) : null}
      </section>
    );

  return (
    <section aria-label="Property" className={cn(panel, "flex items-end justify-between gap-4 overflow-hidden")}>
      <div className="min-w-0 self-center p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-2xl font-medium leading-tight sm:text-[2rem]">{tidy(p.street)}</h2>
          <Badge tone={s.archived.includes(pid) ? "muted" : "good"}>{s.archived.includes(pid) ? "Archived" : "Active"}</Badge>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-body">
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-gold-text" /> {tidy(p.suburb)} {p.state} {p.postcode}
        </p>
        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-body">
          {facts.map(({ text, icon: Icon }) => (
            <li key={text} className="inline-flex items-center gap-1.5">
              <Icon aria-hidden="true" className="size-4 text-muted" /> {text}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setEditing(true)} className={cn(btnOutline("sm"), "mt-4")}>
          <Pencil aria-hidden="true" className="size-3.5" /> Edit details
        </button>
      </div>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="w-1/3 max-w-80 self-stretch object-cover max-sm:hidden" />
      ) : (
        <HomeArt className="-mb-1 mr-8 mt-4 h-44 w-auto shrink-0 max-sm:hidden" />
      )}
    </section>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Bell, Check, ChevronRight, DollarSign, ListTodo, Mail, MapPin, Pencil, ShieldCheck, Sparkles, Trash2, Wrench } from "lucide-react";
import { sampleThreads } from "@/content/dummy-data";
import { intentions, sampleReport } from "@/content/onboarding";
import { MAIN_PROPERTY, formatMoney, hasSamples, ofProperty, removeProperty, saveProperty } from "@/lib/app-store";
import { attentionItems } from "@/lib/attention";
import { byCategory, daysUntil, monthly, propertyStatus, valueOf, valueTrend, weeklyRent } from "@/lib/figures";
import { sectionHref } from "@/lib/nav";
import { btnGold, btnInk, btnOutline, cn, focusRing, input } from "@/lib/ui";
import { Badge, EmptyChart, Kpi, MiniBars, SectionTitle, Sparkline, card, moreLink, toneText, type Tone } from "../../kit";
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

/** Staging's property overview: who and where, four numbers, money, what's due, the area, messages, value, AI. */
export function Overview({ s, p, pid }: SectionProps) {
  const money = (n: number) => formatMoney(n, p.country);
  const txns = ofProperty(s.transactions, pid);
  const months = monthly(txns);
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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Estimated value" value={money(valueOf(p))} note={p.value ? `Your estimate ${money(p.value)}` : "Based on homes nearby"} />
        <Kpi label="Weekly rent" value={rent ? money(rent) : "–"} note={rent ? "From the current lease" : "Add a tenant"} />
        <Kpi label="Net total" value={txns.length ? money(income - expenses) : "–"} note={txns.length ? "Last 12 months" : "Add income"} tone={txns.length ? (income >= expenses ? "good" : "danger") : "muted"} />
        <Kpi label="Status" value={status} note={lease?.ends ? (daysUntil(lease.ends) >= 0 ? `Lease ends in ${daysUntil(lease.ends)} days` : "Lease has ended") : "No current lease"} />
      </div>

      <section aria-label="Income trend" className={cn(card, "lg:col-span-6")}>
        <p className="text-xs text-muted">Income trend · 12 months</p>
        <p className="mt-1 font-display text-2xl">{txns.length ? money(income) : "–"}</p>
        <div className="mt-6">{txns.length ? <MiniBars tone="good" format={money} data={months.map((m) => ({ label: m.label, value: m.income }))} /> : <EmptyChart label="Income shows here once you add it." />}</div>
      </section>
      <section aria-label="Expense trend" className={cn(card, "lg:col-span-6")}>
        <p className="text-xs text-muted">Expense trend · 12 months</p>
        <p className="mt-1 font-display text-2xl">{txns.length ? money(expenses) : "–"}</p>
        <div className="mt-6">{txns.length ? <MiniBars tone="danger" format={money} data={months.map((m) => ({ label: m.label, value: m.expenses }))} /> : <EmptyChart label="Expenses show here once you add them." />}</div>
      </section>

      <section aria-label="Expense categories" className={card}>
        <SectionTitle icon={DollarSign} title="Expense categories" right={more(sectionHref(pid, "financials"), "financials")} />
        {cats.length ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {cats.map((c) => (
              <li key={c.label} className="rounded-xl border border-line bg-card p-4">
                <p className="text-xs text-muted">{c.label}</p>
                <p className="mt-1 font-display text-xl">{money(c.total)}</p>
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
              const Icon = kindIcon[r.kind];
              return (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-peach text-gold-text">
                    <Icon aria-hidden="true" className="size-3.5" />
                  </span>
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
        <SectionTitle icon={Check} title={`Tasks · ${tasks.length}`} right={more("/tasks", "tasks")} />
        {tasks.length ? (
          <ul className="mt-3 space-y-2">
            {tasks.slice(0, 4).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3 py-2.5">
                <span className="min-w-0 truncate text-sm">{t.title}</span>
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
          <StatusRow href={sectionHref(pid, "compliance")} label="Compliance records" value={String(checks.length)} note={!checks.length ? "None on file yet" : overdue ? `${overdue} overdue` : "All up to date"} tone={!checks.length ? "muted" : overdue ? "danger" : "good"} />
          <StatusRow href={sectionHref(pid, "maintenance")} label="Open maintenance" value={String(repairs)} note={repairs ? "Awaiting action" : "Nothing outstanding"} tone={repairs ? "gold" : "muted"} />
        </div>
      </section>

      <section aria-label="Suburb insights" className={cn(card, "lg:col-span-7")}>
        <SectionTitle icon={BarChart3} title="Suburb insights" right={<span className="text-xs text-muted">{suburb} {p.state}</span>} />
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
        <p className="text-xs text-muted">Estimated value trend · 12 months</p>
        <p className="mt-1 font-display text-2xl">{money(valueOf(p))}</p>
        <div className="mt-4 h-40">
          <Sparkline data={trend} label={`Estimated value went from ${money(trend[0])} to ${money(trend[trend.length - 1])} in 12 months`} />
        </div>
        <p className="mt-2 text-[11px] text-muted">Demo estimate, not a valuation.</p>
      </section>

      <AskCard street={tidy(p.street)} />
    </div>
  );
}

function StatusRow({ href, label, value, note, tone }: { href: string; label: string; value: string; note: string; tone: Tone }) {
  return (
    <Link href={href} className={cn("flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3 py-2.5 hover:border-rule", focusRing)}>
      <span>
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
          <button key={t} type="button" onClick={() => ask(t)} className={cn("w-full rounded-lg border border-line bg-card px-3 py-2.5 text-left text-xs hover:border-gold/50", focusRing)}>
            {t}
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
          Ask
        </button>
      </form>
    </section>
  );
}

function HeaderCard({ s, p, pid }: SectionProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const facts = [p.type, `${p.beds} bed`, `${p.baths} bath`, `${p.cars} car`, intentions.find((i) => i.id === s.intention)?.title].filter(Boolean);

  if (editing)
    return (
      <section aria-label="Edit property details" className={card}>
        <h2 className="font-display text-2xl">Edit property details</h2>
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
                  Yes, remove
                </button>
                <button type="button" className={btnOutline("sm")} onClick={() => setRemoving(false)}>
                  Cancel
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
    <section aria-label="Property" className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-2xl">{tidy(p.street)}</h2>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" /> {tidy(p.suburb)} {p.state} {p.postcode}
          </p>
        </div>
        <Badge tone="good">Active</Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {facts.map((f) => (
          <Badge key={f}>{f}</Badge>
        ))}
        <button type="button" onClick={() => setEditing(true)} className={cn("ml-1 inline-flex min-h-8 items-center gap-1 rounded-sm text-xs font-medium text-gold-text hover:underline", focusRing)}>
          <Pencil aria-hidden="true" className="size-3" /> Edit details
        </button>
      </div>
    </section>
  );
}

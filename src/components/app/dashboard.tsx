"use client";

import Link from "next/link";
import { Building2, Check, ChevronRight, ListTodo, Plus, ShieldCheck, Wrench } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { TOTAL_STEPS, steps } from "@/content/onboarding";
import { MAIN_PROPERTY, allProperties, firstName, formatDate, formatMoney, getProperty, ofProperty, update, type AppState } from "@/lib/app-store";
import { levelOf, nextUnlock, sectionHref, unlockProgress } from "@/lib/unlocks";
import { btnGold, btnOutline, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "./app-shell";
import { DashboardSkeleton } from "./skeletons";
import { tidy } from "./steps/report-personal";
import { WelcomeDialog } from "./welcome-dialog";

/*
 * Dashboard (owner, 19 Dec 2026): clean, glance-first, nothing repeated.
 * Staging showed "connect an account" in four places (banner, header pill, checklist, side card) and the AI in two.
 * Here every idea has one home:
 *   - what needs you          → "Needs your attention" (tasks, repairs and renewals together, soonest first)
 *   - how you're doing        → four numbers at the top (compliance risk lives in its number, not a second card)
 *   - what to do next         → "Your next step" (setup, then the action that unlocks the next features)
 *   - your properties         → one list with Add property
 * The AI is the chat button (bottom right); alerts are the bell; plans are in the sidebar footer.
 */

export function Dashboard() {
  return (
    <AppShell title="Dashboard" skeleton={<DashboardSkeleton />}>
      {(s) => (
        <>
          <DashboardBody s={s} />
          {s.reportSeen && s.intro !== "done" ? <WelcomeDialog s={s} /> : null}
        </>
      )}
    </AppShell>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

type Attention = { id: string; kind: "Task" | "Repair" | "Safety check"; title: string; meta: string; date: string; taskId?: string; propertyId: string };

const pid = (x: { propertyId?: string }) => x.propertyId ?? MAIN_PROPERTY;

export function attentionItems(s: AppState): Attention[] {
  const items: Attention[] = [
    ...s.issues.map((i) => ({ id: i.id, kind: "Repair" as const, title: i.title, meta: "Open repair", date: "", propertyId: pid(i) })),
    ...s.tasks
      .filter((t) => !t.done)
      .map((t) => ({ id: t.id, kind: "Task" as const, title: t.title, meta: t.due ? `Due ${formatDate(t.due)}` : t.category, date: t.due, taskId: t.id, propertyId: pid(t) })),
    ...s.compliance.map((c) => ({ id: c.id, kind: "Safety check" as const, title: c.title, meta: c.renews ? `Renews ${formatDate(c.renews)}` : c.kind, date: c.renews, propertyId: pid(c) })),
  ];
  // Undated repairs first, then soonest date.
  return items.sort((a, b) => (a.date || "0000").localeCompare(b.date || "0000"));
}

const kindIcon = {
  Task: <ListTodo aria-hidden="true" className="size-4" />,
  Repair: <Wrench aria-hidden="true" className="size-4" />,
  "Safety check": <ShieldCheck aria-hidden="true" className="size-4" />,
};

const isoIn = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

function risk(s: AppState) {
  const today = isoIn(0);
  const overdue = s.compliance.filter((c) => c.renews && c.renews < today).length;
  const soon = s.compliance.filter((c) => c.renews && c.renews >= today && c.renews <= isoIn(30)).length;
  if (overdue) return { value: "High", note: `${overdue} overdue`, tone: "danger" as const };
  if (soon) return { value: "Medium", note: `${soon} renew within 30 days`, tone: "gold" as const };
  return { value: "Low", note: s.compliance.length ? "Everything up to date" : "No checks recorded yet", tone: "neutral" as const };
}

function DashboardBody({ s }: { s: AppState }) {
  const props = allProperties(s);
  const items = attentionItems(s);
  const r = risk(s);
  const country = props[0]?.country ?? "AU";
  const total = props.reduce((n, p) => n + (p.value ?? 0), 0);
  const many = props.length > 1;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-[clamp(1.6rem,3vw,2.1rem)] font-normal leading-tight text-ink">
          {greeting()}, {tidy(firstName(s))}.
        </p>
        <p className="mt-1 text-[15px] text-body">
          {items.length ? `${items.length} ${items.length === 1 ? "thing needs" : "things need"} your attention.` : "Nothing needs you right now."}
        </p>
      </div>

      <NextStep s={s} />

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label={many ? "Portfolio value" : "Property value"} value={props.length ? formatMoney(total, country) : "–"} note={props.length ? `${props.length} ${props.length === 1 ? "property" : "properties"} · your estimate` : "Add a property"} />
        <Kpi label="Needs you" value={String(items.filter((i) => i.kind !== "Safety check").length)} note={`${s.tasks.filter((t) => !t.done).length} tasks · ${s.issues.length} repairs`} />
        <Kpi label="Compliance risk" value={r.value} note={r.note} />
        <Kpi label="Net monthly income" value="–" note="Add income or connect an app" />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="attn-h" className={cn(panel, "self-start")}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 id="attn-h" className="text-xl font-medium">
              Needs your attention
            </h2>
            <Link href="/tasks" className="text-sm font-medium text-gold-text underline-offset-4 hover:underline">
              All tasks
            </Link>
          </div>
          {items.length ? (
            <ul className="divide-y divide-line">
              {items.slice(0, 8).map((i) => {
                const prop = getProperty(s, i.propertyId);
                return (
                  <li key={i.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-peach text-gold-text">{kindIcon[i.kind]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{i.title}</span>
                      <span className="block truncate text-sm text-body">
                        {i.kind} · {i.meta}
                        {many && prop ? ` · ${tidy(prop.street)}` : ""}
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
                    ) : (
                      <Link
                        href={sectionHref(i.propertyId, i.kind === "Repair" ? "maintenance" : "compliance")}
                        className={cn("flex size-9 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink", focusRing)}
                        aria-label={`Open ${i.title}`}
                      >
                        <ChevronRight aria-hidden="true" className="size-5" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-5 py-10 text-center">
              <Check aria-hidden="true" className="mx-auto size-8 text-gold-text" />
              <p className="mt-2 text-[15px] text-body">You&apos;re up to date. New tasks, repairs and renewals will show here.</p>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <Properties s={s} />
          <TrialCard />
        </div>
      </div>
    </div>
  );
}

/*
 * One card for "what next": first finishing setup, then the single action that unlocks the next features
 * (goal-gradient + Zeigarnik: a visible level and one clear step). Gold button only here, so it's the one CTA.
 */
function NextStep({ s }: { s: AppState }) {
  const props = allProperties(s);
  const next = nextUnlock(s, `/properties/${s.activePropertyId || props[0]?.id || MAIN_PROPERTY}`);
  if (!next) return null;
  const { open, total } = unlockProgress(s);
  const level = levelOf(s);
  const setup = !s.setupDone;
  return (
    <section aria-labelledby="next-h" className={cn(panel, "overflow-hidden")}>
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0 flex-1">
          <h2 id="next-h" className="text-xl font-medium">
            {setup ? `Finish setting up: step ${Math.min(s.step, TOTAL_STEPS)} of ${TOTAL_STEPS}` : next.action}
          </h2>
          <p className="mt-1 text-[15px] text-body">
            {setup ? steps[Math.min(s.step, TOTAL_STEPS) - 1].title : `Opens ${next.opens.slice(0, 2).join(" and ")}${next.opens.length > 2 ? " and more" : ""}.`}
          </p>
          <div className="mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-card" role="progressbar" aria-label={`Level ${level} of 4`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={open}>
            <div className="h-full rounded-full bg-gold" style={{ width: `${(open / total) * 100}%` }} />
          </div>
        </div>
        <Link href={next.href} className={cn(btnGold("md"), "shrink-0")}>
          {setup ? "Continue setup" : "Start"}
        </Link>
      </div>
    </section>
  );
}

function Properties({ s }: { s: AppState }) {
  const props = allProperties(s);
  return (
    <section aria-labelledby="props-h" className={panel}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="props-h" className="text-xl font-medium">
          Your properties
        </h2>
        {props.length > 1 ? (
          <Link href="/properties" className="text-sm font-medium text-gold-text underline-offset-4 hover:underline">
            See all
          </Link>
        ) : null}
      </div>
      {props.length ? (
        <ul className="divide-y divide-line">
          {props.map((p) => {
            const photo = ofProperty(s.photos, p.id).find((x) => x.src)?.src;
            const open = ofProperty(s.tasks, p.id).filter((t) => !t.done).length + ofProperty(s.issues, p.id).length;
            return (
              <li key={p.id}>
                <Link href={`/properties/${p.id}`} className={cn("flex items-center gap-3 px-5 py-3.5 hover:bg-card/60", focusRing)}>
                  <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius)] bg-card">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" className="size-full object-cover" />
                    ) : (
                      <Building2 aria-hidden="true" className="size-5 text-rule" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{tidy(p.street)}</span>
                    <span className="block truncate text-sm text-body">
                      {tidy(p.suburb)} · {formatMoney(p.value, p.country)}
                    </span>
                  </span>
                  {open ? <Chip tone="gold">{open} open</Chip> : null}
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 py-6 text-[15px] text-body">Add your first property to see its records here.</p>
      )}
      <div className="border-t border-line px-5 py-3">
        <Link href="/properties/new" className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-gold-text underline-offset-4 hover:underline", focusRing)}>
          <Plus aria-hidden="true" className="size-4" /> Add a property
        </Link>
      </div>
    </section>
  );
}

/** Phones only (desktop shows this in the sidebar). Framed around keeping what they built, not a hard sell. */
function TrialCard() {
  return (
    <section aria-label="Your trial" className={cn(panel, "p-5 lg:hidden")}>
      <p className="font-medium">Free trial: 14 days left</p>
      <p className="mt-1 text-sm text-body">Choose a plan before it ends to keep your records, reminders and area reports going.</p>
      <Link href="/plans" className={cn(btnOutline("md"), "mt-3 w-full")}>
        See plans
      </Link>
    </section>
  );
}

function Kpi({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={cn(panel, "min-w-0 p-4 sm:p-5")}>
      <p className="text-[13px] font-normal text-body sm:text-sm">{label}</p>
      <p className="mt-1 truncate text-[1.3rem] font-semibold leading-tight tracking-tight tabular-nums sm:text-[1.75rem]">{value}</p>
      <p className="mt-1 truncate text-sm text-body" title={note}>
        {note}
      </p>
    </div>
  );
}

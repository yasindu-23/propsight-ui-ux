"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, BellDot, Check, CheckCheck, ChevronRight, CircleAlert, Globe, Layers, ListTodo, RotateCcw, ShieldCheck, UserRound, Wrench, type LucideIcon } from "lucide-react";
import { Illustration } from "@/components/illustration";
import { MAIN_PROPERTY, formatDate, type AppState } from "@/lib/app-store";
import { btnOutline, cn, focusRing, panel } from "@/lib/ui";
import { sectionHref } from "@/lib/nav";
import { AppShell } from "../app-shell";
import { Badge, FilterBar, FilterSelect, IconTile, SearchBox, Tabs } from "../kit";
import { PageSkeleton } from "../skeletons";
import { tidy } from "../steps/report-personal";

export function AlertsPage() {
  return (
    <AppShell title="Alerts" skeleton={<PageSkeleton />}>
      {(s) => <AlertsBody s={s} />}
    </AppShell>
  );
}

type Kind = "renewal" | "task" | "repair" | "people" | "area" | "welcome";
type AlertItem = { id: string; kind: Kind; title: string; text: string; href: string; action: string; when?: string; urgent?: boolean };

const kinds: Record<Kind, { label: string; icon: LucideIcon }> = {
  renewal: { label: "Renewals", icon: ShieldCheck },
  task: { label: "Tasks", icon: ListTodo },
  repair: { label: "Repairs", icon: Wrench },
  people: { label: "People", icon: UserRound },
  area: { label: "Area news", icon: Globe },
  welcome: { label: "Propsights", icon: Bell },
};
const ANY_KIND = "All types";

function isoDay(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Built from the user's own records, so nothing stale (staging kept "Add your first property" after one was added). */
function buildAlerts(s: AppState): AlertItem[] {
  const today = isoDay();
  const soon = isoDay(30);
  const later = isoDay(60);
  const dated: AlertItem[] = [];
  const other: AlertItem[] = [];

  for (const c of s.compliance) {
    if (!c.renews || c.renews > later) continue;
    const past = c.renews < today;
    dated.push({
      id: `renewal-${c.id}`,
      kind: "renewal",
      title: past ? `${c.title} has expired` : `${c.title} renews soon`,
      text: `${c.kind}. ${past ? "It was due" : "Renewal date"} ${formatDate(c.renews)}. Book the check so you stay covered.`,
      href: sectionHref(c.propertyId ?? MAIN_PROPERTY, "compliance"),
      action: "Open compliance",
      when: c.renews,
      urgent: c.renews <= soon,
    });
  }

  for (const t of s.tasks) {
    if (t.done || !t.due) continue;
    const past = t.due < today;
    dated.push({
      id: `task-${t.id}`,
      kind: "task",
      title: past ? `Overdue: ${t.title}` : `Task due: ${t.title}`,
      text: `${t.category} task, ${past ? "was due" : "due"} ${formatDate(t.due)}.`,
      href: "/tasks",
      action: "Go to tasks",
      when: t.due,
      urgent: t.due <= isoDay(14),
    });
  }

  for (const i of s.issues) {
    other.push({
      id: `repair-${i.id}`,
      kind: "repair",
      title: `Open repair: ${i.title}`,
      text: i.notes ? i.notes : "Still open. Mark it fixed on the property page once it's sorted.",
      href: sectionHref(i.propertyId ?? MAIN_PROPERTY, "maintenance"),
      action: "Open maintenance",
      urgent: true,
    });
  }

  const a = s.accountant;
  other.push(
    a.invited
      ? {
          id: "accountant-invited",
          kind: "people",
          title: `Invite sent to ${a.name || a.email}`,
          text: `${a.name ? `${a.name}${a.firm ? ` from ${a.firm}` : ""}` : "Your accountant"} can see your records once they accept. We'll tell you when they join.`,
          href: "/onboarding/5",
          action: "View invite",
        }
      : {
          id: "accountant-none",
          kind: "people",
          title: "Invite your accountant",
          text: "Give your accountant read-only access so tax time takes minutes, not days.",
          href: "/onboarding/5",
          action: "Invite accountant",
        },
  );

  const suburb = s.property ? tidy(s.property.suburb) : undefined;
  other.push(
    s.intelligence.on
      ? {
          id: "area-on",
          kind: "area",
          title: "Area updates are on",
          text: `You'll get ${s.intelligence.frequency.toLowerCase()} news on sales, rents and plans${suburb ? ` around ${suburb}` : ""}.`,
          href: "/onboarding/7",
          action: "Change settings",
        }
      : {
          id: "area-off",
          kind: "area",
          title: "Area updates are off",
          text: `Turn them on to hear about sales, rents and plans${suburb ? ` around ${suburb}` : " near your property"}.`,
          href: "/onboarding/7",
          action: "Turn on",
        },
  );

  other.push(
    s.property
      ? {
          id: "welcome",
          kind: "welcome",
          title: "Welcome to Propsights",
          text: `${tidy(s.property.street)} is set up. Renewals, due tasks and area intelligence will show here.`,
          href: "/dashboard",
          action: "Go to dashboard",
        }
      : {
          id: "welcome",
          kind: "welcome",
          title: "Welcome to Propsights",
          text: "Add your first property to start getting reminders.",
          href: "/onboarding/3",
          action: "Add your property",
        },
  );

  dated.sort((x, y) => (x.when ?? "").localeCompare(y.when ?? ""));
  // Urgent first: soon-dated items and open repairs, then the rest.
  const all = [...dated, ...other];
  return [...all.filter((x) => x.urgent), ...all.filter((x) => !x.urgent)];
}

type Show = "all" | "unread";

function AlertsBody({ s }: { s: AppState }) {
  const [read, setRead] = useState<string[]>([]);
  const [show, setShow] = useState<Show>("all");

  const alerts = buildAlerts(s);
  const unread = alerts.filter((a) => !read.includes(a.id));
  const [kind, setKind] = useState(ANY_KIND);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const inShow = show === "unread" ? unread : alerts;
  const shown = inShow.filter((a) => (kind === ANY_KIND || kinds[a.kind].label === kind) && (!q || `${a.title} ${a.text}`.toLowerCase().includes(q)));
  const filtered = !!q || kind !== ANY_KIND;
  const clear = () => {
    setQuery("");
    setKind(ANY_KIND);
  };
  const markRead = (id: string) => setRead((r) => (r.includes(id) ? r : [...r, id]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-body">
          {alerts.length} {alerts.length === 1 ? "alert" : "alerts"}, {unread.length} unread
        </p>
        <button type="button" className={btnOutline("md")} disabled={!unread.length} onClick={() => setRead(alerts.map((a) => a.id))}>
          <CheckCheck aria-hidden="true" className="size-4" /> Mark all read
        </button>
      </div>

      <div className="space-y-3">
        <Tabs
          label="Show alerts"
          value={show}
          onChange={setShow}
          options={[
            { id: "all", label: "All", icon: Bell, count: alerts.length },
            { id: "unread", label: "Unread", icon: BellDot, count: unread.length },
          ]}
        />
        <FilterBar label="Filter alerts" shown={shown.length} total={inShow.length} onClear={filtered ? clear : undefined}>
          <SearchBox label="Search alerts" placeholder="Search alerts" value={query} onChange={setQuery} />
          <FilterSelect label="Type" icon={Layers} value={kind} any={ANY_KIND} options={[...new Set(alerts.map((a) => kinds[a.kind].label))]} optionIcon={(o) => Object.values(kinds).find((k) => k.label === o)?.icon ?? Bell} onChange={setKind} />
        </FilterBar>
      </div>

      {shown.length ? (
        <ul className={cn(panel, "divide-y divide-line overflow-hidden")} aria-label="Alerts">
          {shown.map((a) => {
            const isUnread = !read.includes(a.id);
            return (
              <li key={a.id} className={cn("flex gap-3 px-5 py-4", isUnread && "bg-peach/20")}>
                <span className="relative mt-0.5 h-10 shrink-0">
                  <IconTile icon={kinds[a.kind].icon} size="md" />
                  {isUnread ? <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-gold" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className={cn("text-sm text-ink", isUnread ? "font-semibold" : "font-medium")}>{a.title}</span>
                    {isUnread ? <span className="sr-only">(unread)</span> : null}
                    {a.urgent ? (
                      <Badge tone="gold" icon={CircleAlert}>
                        Needs you
                      </Badge>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{a.text}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Link
                      href={a.href}
                      onClick={() => markRead(a.id)}
                      className={cn("inline-flex items-center gap-1 rounded-sm text-sm font-medium text-gold-text underline-offset-4 hover:underline", focusRing)}
                    >
                      {a.action} <ChevronRight aria-hidden="true" className="size-4" />
                    </Link>
                    {isUnread ? (
                      <button type="button" onClick={() => markRead(a.id)} className={cn("inline-flex items-center gap-1 rounded-sm text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline", focusRing)}>
                        <Check aria-hidden="true" className="size-4" /> Mark as read<span className="sr-only">: {a.title}</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : filtered ? (
        <div className={cn(panel, "px-5 py-10 text-center")}>
          <p className="text-sm text-muted">No alerts match these filters.</p>
          <button type="button" className={cn(btnOutline("sm"), "mt-3")} onClick={clear}>
            <RotateCcw aria-hidden="true" className="size-3.5" /> Clear filters
          </button>
        </div>
      ) : (
        <div className={cn(panel, "grid items-center gap-8 p-8 sm:p-10 md:grid-cols-[1fr_200px]")}>
          <div>
            <h2 className="text-2xl font-medium">You&apos;re all caught up</h2>
            <p className="mt-2 text-sm text-muted">No unread alerts. New renewals, due tasks and area news will show here.</p>
            <button type="button" className={cn(btnOutline("md"), "mt-5")} onClick={() => setShow("all")}>
              <Bell aria-hidden="true" className="size-4" /> Show all alerts
            </button>
          </div>
          <Illustration name="maintenance-reminder" className="max-w-[200px]" sizes="200px" />
        </div>
      )}
    </div>
  );
}

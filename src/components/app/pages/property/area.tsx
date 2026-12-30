"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChartLine, Check, FileChartColumn, Globe, Lightbulb, RefreshCw, Settings2, Store, TreePine, TrendingUp, UsersRound, type LucideIcon } from "lucide-react";
import { Switch } from "@/components/app/controls";
import { frequencies, sampleReport, topics } from "@/content/onboarding";
import { formatDate, getState, uid, update, type AppState } from "@/lib/app-store";
import { btnGold, cn, focusRing, label as labelCls, panel } from "@/lib/ui";
import { IconTile, PageHead, SectionTitle, Tabs, card, moreLink } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { statIcon } from "./insights";
import { today, type SectionProps } from "./shared";

/*
 * Area intelligence (owner, 19 Dec 2026). Three simple parts:
 *   1. Settings: automatic reports on/off, how often, which topics. Saved straight away as the default for every property.
 *   2. The report: built in place the first time the page opens, shown instantly after that. "New report" plays the
 *      setup steps' full-screen report animation (owner, 30 Dec 2026), then shows the new one.
 *   3. Past reports: every report made is kept and can be opened again.
 */
const topicIcon: Record<string, LucideIcon> = { market: Store, reports: ChartLine, invest: TrendingUp, people: UsersRound, environment: TreePine };
const AREA_STEPS = ["Reading recent sales nearby", "Checking rents and vacancies", "Scanning planning and council news", "Writing your summary"];

const loadAnimation = () => import("../../steps/ai-report").then((m) => m.ReportAnimation);
const ReportAnimation = dynamic(loadAnimation, { ssr: false });

/** Keeps a new report for this property and returns its id. */
function addReport(pid: string) {
  const rep = { id: uid(), propertyId: pid, date: today(), topics: getState().intelligence.topics, auto: false };
  update((st) => ({
    areaHistory: [rep, ...(st.areaHistory ?? [])],
    areaReports: { ...(st.areaReports ?? {}), [pid]: st.areaReports?.[pid] ?? rep.date },
  }));
  return rep.id;
}

export function Area({ s, p, pid }: SectionProps) {
  const suburb = tidy(p.suburb);
  const history = (s.areaHistory ?? []).filter((r) => r.propertyId === pid);
  // Reports made before the history existed: show them as the first report.
  const legacy = s.areaReports?.[pid];
  const made = history.length ? history : legacy ? [{ id: "first", propertyId: pid, date: legacy, topics: s.intelligence.topics, auto: true }] : [];
  // Demo: two earlier monthly reports, so there is always something to look back at.
  const monthsBefore = (iso: string, n: number) => {
    const d = new Date(iso);
    d.setMonth(d.getMonth() - n);
    return d.toISOString().slice(0, 10);
  };
  const oldest = made[made.length - 1]?.date;
  const reports = oldest
    ? [...made, ...[1, 2].map((n) => ({ id: `demo-${n}`, propertyId: pid, date: monthsBefore(oldest, n), topics: made[made.length - 1].topics, auto: true }))]
    : [];
  const [building, setBuilding] = useState(!reports.length);
  const [animating, setAnimating] = useState(false);
  const [step, setStep] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [topic, setTopic] = useState("all");
  const shown = reports.find((r) => r.id === openId) ?? reports[0];

  useEffect(() => {
    if (!building) return;
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const each = quick ? 250 : 900;
    const timers = AREA_STEPS.map((_, i) => window.setTimeout(() => setStep(i + 1), each * (i + 1)));
    const done = window.setTimeout(() => {
      setOpenId(addReport(pid));
      setBuilding(false);
      setStep(0);
    }, each * AREA_STEPS.length + 400);
    return () => [...timers, done].forEach((x) => window.clearTimeout(x));
  }, [building, pid]);

  const showNew = () => {
    setOpenId(addReport(pid));
    setTopic("all");
    setAnimating(false);
  };
  const setIntel = (change: Partial<AppState["intelligence"]>) => {
    update((st) => ({ intelligence: { ...st.intelligence, ...change } }));
    setSaved(true);
  };
  const toggleTopic = (id: string) => {
    const has = s.intelligence.topics.includes(id);
    if (has && s.intelligence.topics.length === 1) return; // keep at least one topic
    setIntel({ topics: has ? s.intelligence.topics.filter((x) => x !== id) : [...s.intelligence.topics, id] });
  };

  const settings = (
    <section aria-labelledby="area-settings-h" className={card}>
      <SectionTitle icon={Settings2} id="area-settings-h" title="Settings" right={saved ? <span className="text-xs text-muted" aria-live="polite">Saved</span> : null} />
      <div className="mt-4 space-y-5">
        <Switch checked={s.intelligence.on} onChange={(on) => setIntel({ on })} label="Automatic reports" />
        {s.intelligence.on ? (
          <Tabs label="How often" value={s.intelligence.frequency} options={frequencies.map((f) => ({ id: f.id, label: f.id }))} onChange={(frequency) => setIntel({ frequency })} />
        ) : null}
        <div>
          <p className={labelCls}>Topics</p>
          <div className="flex flex-wrap gap-2">
            {topics.map((tp) => {
              const on = s.intelligence.topics.includes(tp.id);
              return (
                <button
                  key={tp.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleTopic(tp.id)}
                  className={cn("flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs transition-colors sm:h-8", focusRing, on ? "border-transparent bg-peach text-ink" : "border-line bg-white text-body hover:border-rule")}
                >
                  {on ? <Check aria-hidden="true" className="size-3.5 text-gold-text" /> : null}
                  {tp.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );

  if (animating) return <ReportAnimation s={s} p={p} onDone={showNew} />;

  if (building) {
    return (
      <section aria-live="polite" className={cn(panel, "max-w-xl overflow-hidden")}>
        <div className="border-b border-line p-5">
          <h3 className="text-2xl font-medium">{suburb}</h3>
          <p className="mt-1 text-sm text-muted">Making your report…</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
            <div className="h-full rounded-full bg-gold transition-[width] duration-700 ease-[var(--ease-smooth)]" style={{ width: `${(step / AREA_STEPS.length) * 100}%` }} />
          </div>
        </div>
        <ol className="divide-y divide-line px-5">
          {AREA_STEPS.map((label, i) => {
            const state = i < step ? "done" : i === step ? "now" : "next";
            return (
              <li key={label} className="flex items-center gap-3 py-3">
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", state === "done" ? "bg-peach text-gold-text" : state === "now" ? "border-2 border-gold" : "border-2 border-line")}>
                  {state === "done" ? <Check aria-hidden="true" className="size-3.5" strokeWidth={3} /> : null}
                </span>
                <span className={cn("text-sm", state === "next" ? "text-muted" : "text-ink")}>{label}</span>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const r = sampleReport(suburb, p.country);
  const covered = shown?.topics.length ? shown.topics : r.insights.map((x) => x.topic);
  const all = r.insights.filter((x) => covered.includes(x.topic));
  const tabs = topics.filter((t) => all.some((x) => x.topic === t.id));
  const open = tabs.some((t) => t.id === topic) ? topic : "all";
  const insights = open === "all" ? all : all.filter((x) => x.topic === open);

  return (
    <div className="ps-step-in grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-5">
        <PageHead
          icon={Globe}
          title={`What's happening in ${suburb}`}
          text={`Report of ${formatDate(shown.date)}. Demo figures.`}
          right={
            <button
              type="button"
              onPointerEnter={() => void loadAnimation()}
              onClick={() => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? showNew() : setAnimating(true))}
              className={btnGold("sm")}
            >
              <RefreshCw aria-hidden="true" className="size-3.5" /> New report
            </button>
          }
        />

        <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {r.stats.map((st) => (
            <div key={st.label} className={cn(panel, "p-4 sm:p-5")}>
              <IconTile icon={statIcon(st.label)} />
              <dt className="mt-3 text-[13px] text-muted">{st.label}</dt>
              <dd className="mt-0.5 font-display text-2xl">{st.value}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="area-know-h" className={card}>
          <SectionTitle icon={Lightbulb} id="area-know-h" title="Worth knowing" />
          {tabs.length > 1 ? (
            <div className="mt-4">
              <Tabs label="Topic" value={open} onChange={setTopic} options={[{ id: "all", label: "All", icon: Globe }, ...tabs.map((t) => ({ id: t.id, label: t.short, icon: topicIcon[t.id] }))]} />
            </div>
          ) : null}
          <ul className="mt-2 divide-y divide-line">
            {insights.map((i) => (
              <li key={i.title} className="flex items-start gap-3 py-4">
                <IconTile icon={topicIcon[i.topic] ?? Globe} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{i.title}</p>
                  <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-body">{i.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/report" className={cn(moreLink, "mt-2")}>
            Read the full report <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </section>
      </div>

      <div className="space-y-5">
        {settings}
        {reports.length ? (
          <section aria-labelledby="area-past-h" className={card}>
            <SectionTitle icon={FileChartColumn} id="area-past-h" title="Reports" />
            <ul className="-mx-2 mt-3 space-y-0.5">
              {reports.map((rep) => (
                <li key={rep.id}>
                  <button
                    type="button"
                    aria-current={rep.id === shown.id ? "true" : undefined}
                    onClick={() => {
                      setOpenId(rep.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={cn("w-full rounded-lg px-2 py-2 text-left text-sm", focusRing, rep.id === shown.id ? "bg-peach" : "hover:bg-card")}
                  >
                    {formatDate(rep.date)}
                    {rep.id === reports[0].id ? <span className="text-muted"> (latest)</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Building2, CalendarDays, ChevronRight, CircleDollarSign, Home, Info, KeyRound, LayoutGrid, Percent, Tag, TrendingUp, type LucideIcon } from "lucide-react";
import { sampleFactors } from "@/content/dummy-data";
import { sampleReport } from "@/content/onboarding";
import { formatMoney } from "@/lib/app-store";
import { monthly, valueOf, valueTrend } from "@/lib/figures";
import { cn, panel } from "@/lib/ui";
import { Badge, IconTile, PageHead, SectionTitle, Sparkline, Tabs, card, inset, moreLink } from "../../kit";
import { tidy } from "../../steps/report-personal";
import type { SectionProps } from "./shared";

type Impact = "all" | "Helps" | "Headwind";
/** Icon for a market figure, from the words in its label. */
export const statIcon = (label: string): LucideIcon => {
  const l = label.toLowerCase();
  return l.includes("yield") || l.includes("growth") || l.includes("vacan") ? Percent : l.includes("rent") ? KeyRound : l.includes("day") ? CalendarDays : l.includes("price") || l.includes("value") ? Tag : CircleDollarSign;
};

export function Insights({ p }: SectionProps) {
  const suburb = tidy(p.suburb);
  const r = sampleReport(suburb, p.country);
  const money = (n: number) => formatMoney(n, p.country);
  const now = valueOf(p);
  const trend = valueTrend(p);
  const gain = now - trend[0];
  const [impact, setImpact] = useState<Impact>("all");
  const factors = [...sampleFactors.rent, ...sampleFactors.value];
  const count = (i: Impact) => factors.filter((f) => i === "all" || f.impact === i).length;
  const near = (n: number) => money(Math.round((now * n) / 1000) * 1000);

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHead icon={TrendingUp} title="What's happening with your property" />

      <section aria-label="Estimated value" className={cn(panel, "grid grid-cols-1 overflow-hidden md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
        <div className="bg-ink p-6 text-white sm:p-7">
          <p className="text-sm text-white/80">Estimated value today</p>
          <p className="mt-2 font-display text-3xl sm:text-4xl">{money(now)}</p>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-gold">
            <TrendingUp aria-hidden="true" className="size-4 shrink-0" /> {money(gain)} ({((gain / trend[0]) * 100).toFixed(1)}%) in 12 months
          </p>
          <p className="mt-1 text-xs text-white/70">
            Range: {near(0.94)} – {near(1.06)}
          </p>
        </div>
        <div className="flex flex-col justify-between p-6 sm:p-7">
          <div className="h-28">
            <Sparkline data={trend} points={monthly([], 12).map((m, i) => ({ name: m.label, text: money(trend[i]) }))} label={`Value went from ${money(trend[0])} to ${money(now)} in 12 months`} />
          </div>
          <p className="mt-4 flex items-start gap-1.5 text-xs text-muted">
            <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" /> Demo figures for illustration, not a valuation.
          </p>
        </div>
      </section>

      <section aria-label="Suburb market data" className={card}>
        <SectionTitle icon={Building2} title={`Suburb market data: ${suburb}`} />
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {r.stats.map((st) => (
            <div key={st.label} className={cn(inset, "p-4")}>
              <IconTile icon={statIcon(st.label)} />
              <dt className="mt-3 text-[13px] text-muted">{st.label}</dt>
              <dd className="mt-0.5 font-display text-xl">{st.value}</dd>
              <dd className="mt-0.5 text-xs text-muted">{st.change}</dd>
            </div>
          ))}
        </dl>
        <Link href="/report" className={cn(moreLink, "mt-4")}>
          Open your full AI report <ChevronRight aria-hidden="true" className="size-3.5" />
        </Link>
      </section>

      <Tabs
        label="What to show"
        value={impact}
        onChange={setImpact}
        options={[
          { id: "all", label: "All", icon: LayoutGrid, count: count("all") },
          { id: "Helps", label: "Helps", icon: ArrowUp, count: count("Helps") },
          { id: "Headwind", label: "Headwind", icon: ArrowDown, count: count("Headwind") },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
        <Factors icon={Home} title="What's affecting rent" list={sampleFactors.rent.filter((f) => impact === "all" || f.impact === impact)} />
        <Factors icon={TrendingUp} title="What's affecting market value" list={sampleFactors.value.filter((f) => impact === "all" || f.impact === impact)} />
      </div>
    </div>
  );
}

function Factors({ icon, title, list }: { icon: typeof Home; title: string; list: { impact: "Helps" | "Headwind"; label: string; detail: string }[] }) {
  return (
    <section aria-label={title} className={card}>
      <SectionTitle icon={icon} title={title} />
      <ul className="mt-3 space-y-2">
        {list.map((f) => (
          <li key={f.label} className={cn(inset, "flex items-start gap-3 p-3.5")}>
            <span className="order-last">
              <Badge tone={f.impact === "Helps" ? "good" : "gold"} icon={f.impact === "Helps" ? ArrowUp : ArrowDown}>
                {f.impact}
              </Badge>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{f.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{f.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

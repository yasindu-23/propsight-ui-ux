import Link from "next/link";
import { Building2, ChevronRight, Home, Info, TrendingUp } from "lucide-react";
import { sampleFactors } from "@/content/dummy-data";
import { sampleReport } from "@/content/onboarding";
import { formatMoney } from "@/lib/app-store";
import { valueOf, valueTrend } from "@/lib/figures";
import { cn } from "@/lib/ui";
import { Badge, PageHead, SectionTitle, Sparkline, card, moreLink } from "../../kit";
import { tidy } from "../../steps/report-personal";
import type { SectionProps } from "./shared";

export function Insights({ p }: SectionProps) {
  const suburb = tidy(p.suburb);
  const r = sampleReport(suburb, p.country);
  const money = (n: number) => formatMoney(n, p.country);
  const now = valueOf(p);
  const trend = valueTrend(p);
  const gain = now - trend[0];
  const near = (n: number) => money(Math.round((now * n) / 1000) * 1000);

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHead icon={TrendingUp} title="What's happening with your property" />

      <section aria-label="Estimated value" className={card}>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs text-muted">Estimated value today</p>
            <p className="mt-1 font-display text-3xl tracking-tight">{money(now)}</p>
            <p className="mt-1 text-sm text-success-text">
              ▲ {money(gain)} ({((gain / trend[0]) * 100).toFixed(1)}%) in 12 months
            </p>
            <p className="mt-1 text-xs text-muted">
              Range: {near(0.94)} – {near(1.06)}
            </p>
          </div>
          <div className="h-20 w-full max-w-xs">
            <Sparkline data={trend} label={`Value went from ${money(trend[0])} to ${money(now)} in 12 months`} />
          </div>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
          <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" /> Demo figures for illustration, not a valuation.
        </p>
      </section>

      <section aria-label="Suburb market data" className={card}>
        <SectionTitle icon={Building2} title={`Suburb market data · ${suburb}`} />
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {r.stats.map((st) => (
            <div key={st.label} className="rounded-xl border border-line bg-card p-4">
              <dt className="text-xs text-muted">{st.label}</dt>
              <dd className="mt-1 font-display text-xl">{st.value}</dd>
              <dd className="mt-0.5 text-[11px] text-muted">{st.change}</dd>
            </div>
          ))}
        </dl>
        <Link href="/report" className={cn(moreLink, "mt-4")}>
          Open your full AI report <ChevronRight aria-hidden="true" className="size-3" />
        </Link>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
        <Factors icon={Home} title="What's affecting rent" list={sampleFactors.rent} />
        <Factors icon={TrendingUp} title="What's affecting market value" list={sampleFactors.value} />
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
          <li key={f.label} className="flex items-start gap-3 rounded-xl border border-line bg-card p-3">
            <Badge tone={f.impact === "Helps" ? "good" : "danger"}>{f.impact}</Badge>
            <span>
              <span className="block text-sm font-medium">{f.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{f.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

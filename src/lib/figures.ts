import { personalFigures } from "@/components/app/steps/report-personal";
import { sampleReport } from "@/content/onboarding";
import { emptyState, ofProperty, type AppState, type ExtraProperty, type Txn } from "./app-store";

/* Every number the signed-in pages show is worked out here, so one measure never has two values. */

/** Same estimate as the AI report. If the owner's own figure is far from the area's, theirs leads. */
export function valueOf(p: ExtraProperty) {
  if (p.value) return Math.round((p.value * 1.042) / 1000) * 1000;
  const r = sampleReport(p.suburb, p.country);
  return personalFigures({ ...emptyState(), property: p }, r.stats[0].value, r.stats[1].value).estimate;
}

/** Twelve monthly estimates ending today (demo: a gentle 4.2% a year with small ups and downs). */
export function valueTrend(p: ExtraProperty) {
  const now = valueOf(p);
  const wobble = [0, 0.002, -0.001, 0.003, 0.001, -0.002, 0.002, 0.004, 0.001, 0.003, 0.001, 0];
  return wobble.map((w, i) => Math.round(now * (1 / 1.042 + (1 - 1 / 1.042) * (i / 11) + w)));
}

const monthFmt = new Intl.DateTimeFormat("en-AU", { month: "short" });

/** The last n months (or those ending in December of `year`), oldest first: key (2026-12), short label and totals. */
export function monthly(list: Txn[], n = 12, year?: number) {
  const now = year ? new Date(year, 11, 1) : new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const income = sum(list, (t) => t.kind === "income" && t.date.startsWith(key));
    const expenses = sum(list, (t) => t.kind === "expense" && t.date.startsWith(key));
    return { key, label: monthFmt.format(d), income, expenses, net: income - expenses };
  });
}

export const sum = (list: Txn[], keep: (t: Txn) => boolean) => list.reduce((n, t) => (keep(t) ? n + t.amount : n), 0);

/** Totals by category, biggest first. */
export function byCategory(list: Txn[]) {
  const totals = new Map<string, number>();
  list.forEach((t) => totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount));
  return [...totals].map(([label, total]) => ({ label, total })).sort((a, b) => b.total - a.total);
}

/** Weekly rent across current leases. */
export const weeklyRent = (s: AppState, pid: string) => ofProperty(s.tenants, pid).reduce((n, t) => (t.status === "Current" ? n + t.rent : n), 0);

/** Gross yield, e.g. 4.0 (%), or null without a rent. */
export function yieldOf(s: AppState, p: ExtraProperty) {
  const rent = weeklyRent(s, p.id);
  return rent ? ((rent * 52) / valueOf(p)) * 100 : null;
}

export const propertyStatus = (s: AppState, pid: string) => (weeklyRent(s, pid) ? "Leased" : "Vacant");

export const daysUntil = (isoDate: string) => Math.ceil((new Date(isoDate + "T00:00:00").getTime() - Date.now()) / 86_400_000);

import type { LucideIcon } from "lucide-react";
import { cn, focusRing, panel } from "@/lib/ui";

/*
 * Staging's building blocks for the signed-in pages, at staging's text sizes:
 * 10-11px badges and axis labels, 12px labels and notes, 14px titles and rows, serif 24-30px for big numbers.
 */

export type Tone = "muted" | "good" | "gold" | "danger";
export const toneText: Record<Tone, string> = { muted: "text-muted", good: "text-success-text", gold: "text-gold-text", danger: "text-danger" };
const toneBadge: Record<Tone, string> = { muted: "bg-paper text-muted", good: "bg-success-soft text-success-text", gold: "bg-peach text-gold-text", danger: "bg-danger-soft text-danger" };

export const card = cn(panel, "p-5");

export function Badge({ tone = "muted", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium", toneBadge[tone])}>{children}</span>;
}

export function SectionTitle({ icon: Icon, title, id, right }: { icon: LucideIcon; title: string; id?: string; right?: React.ReactNode }) {
  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
      <h3 id={id} className="flex items-center gap-2 text-sm font-semibold">
        <Icon aria-hidden="true" className="size-4 text-gold" /> {title}
      </h3>
      {right}
    </div>
  );
}

/** Page heading: gold icon, serif title, one line under it. */
export function PageHead({ icon: Icon, title, text, right, children }: { icon: LucideIcon; title: string; text?: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {children}
        <h2 className="flex items-center gap-2 font-display text-2xl tracking-tight sm:text-3xl">
          <Icon aria-hidden="true" className="size-5 shrink-0 text-gold sm:size-6" /> {title}
        </h2>
        {text ? <p className="mt-1 text-sm text-muted">{text}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function Kpi({ label, value, note, tone = "muted", icon: Icon, big }: { label: string; value: string; note?: string; tone?: Tone; icon?: LucideIcon; big?: boolean }) {
  return (
    <div className={cn(panel, "min-w-0 p-4 sm:p-5")}>
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {Icon ? <Icon aria-hidden="true" className="size-3.5 shrink-0" /> : null}
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("mt-2 truncate font-display tracking-tight", big ? "text-2xl sm:text-3xl" : "text-2xl")} title={value}>
        {value}
      </p>
      {note ? <p className={cn("mt-1.5 text-xs", toneText[tone])}>{note}</p> : null}
    </div>
  );
}

/** Staging's tab bar: a soft track with the open tab as a white tile. Scrolls sideways on phones. */
export function Tabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { id: T; label: string; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <div className="-mx-1 max-w-full overflow-x-auto px-1 py-0.5">
      <div role="radiogroup" aria-label={label} className="inline-flex gap-0.5 rounded-lg bg-paper p-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn("h-9 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors sm:h-7", focusRing, value === o.id ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink")}
          >
            {o.label}
            {o.count ? <span className="ml-1.5 text-xs text-gold-text">{o.count}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Small grid / list switch. */
export function ViewToggle<T extends string>({ value, options, onChange }: { value: T; options: readonly { id: T; label: string; icon: LucideIcon }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label="Layout" className="inline-flex gap-0.5 rounded-lg border border-line bg-white p-0.5">
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          aria-label={label}
          title={label}
          onClick={() => onChange(id)}
          className={cn("flex size-9 items-center justify-center rounded-md transition-colors sm:size-7", focusRing, value === id ? "bg-peach text-gold-text" : "text-muted hover:text-ink")}
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      ))}
    </div>
  );
}

/** What a section says when it has nothing in it, with the one thing to do about it. */
export function Empty({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-rule bg-white p-8 text-center sm:p-10">
      <span className="flex size-12 items-center justify-center rounded-full bg-peach text-gold-text">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-xs text-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}

export function EmptyChart({ label }: { label: string }) {
  return <div className="flex h-full min-h-20 items-center justify-center rounded-lg border border-dashed border-line px-4 text-center text-xs text-muted">{label}</div>;
}

/** Monthly bars. Hover or focus a bar for its figure; the full list is read out to screen readers. */
export function MiniBars({ data, format, tone, className = "h-20" }: { data: { label: string; value: number }[]; format: (n: number) => string; tone: "good" | "danger" | "gold"; className?: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const color = { good: "var(--success)", danger: "var(--danger)", gold: "var(--gold)" }[tone];
  return (
    <div>
      <ul className={cn("flex items-end gap-1.5 sm:gap-2", className)}>
        {data.map((d, i) => (
          <li key={i} className="group relative flex h-full flex-1 items-end justify-center">
            <span className="sr-only">
              {d.label}: {format(d.value)}
            </span>
            <span
              aria-hidden="true"
              className="w-full max-w-7 rounded-t-md transition-opacity group-hover:opacity-80"
              style={{ height: `${d.value ? Math.max(5, (d.value / max) * 100) : 2}%`, background: `color-mix(in oklab, ${color} ${40 + (d.value / max) * 45}%, transparent)` }}
            />
            <span aria-hidden="true" className="pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] text-white group-hover:block">
              {format(d.value)}
            </span>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="mt-1.5 flex gap-1.5 text-[10px] text-muted sm:gap-2">
        {data.map((d, i) => (
          <span key={i} className="flex-1 text-center">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Gold line with a soft fill. `label` says what it shows in words. */
export function Sparkline({ data, label }: { data: number[]; label: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  // A little room under the lowest point, so a small change isn't drawn as a crash.
  const floor = min - (max - min) * 0.35;
  const range = max - floor || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 240, 76 - ((v - floor) / range) * 70]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg role="img" aria-label={label} viewBox="0 0 240 80" preserveAspectRatio="none" className="h-full w-full">
      <defs>
        <linearGradient id="ps-spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L240,80 L0,80 Z`} fill="url(#ps-spark)" />
      <path d={line} fill="none" stroke="var(--gold)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** Quiet text link with a chevron, top right of a card. */
export const moreLink = cn("inline-flex items-center gap-0.5 rounded-sm text-xs font-medium text-gold-text underline-offset-4 hover:underline", focusRing);

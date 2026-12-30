"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpDown, Search, Sparkles, X, type LucideIcon } from "lucide-react";
import { Dropdown } from "@/components/app/controls";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { btnOutline, cn, focusRing, input, panel } from "@/lib/ui";

/*
 * Building blocks for the signed-in pages (owner, 31 Dec 2026): the landing page's look (Lora headings, brand gold
 * and ink, peach icon tiles) on staging's rounded cream cards. Every page uses the same tabs, filters and icon tiles.
 */

export type Tone = "muted" | "good" | "gold" | "danger";
export const toneText: Record<Tone, string> = { muted: "text-muted", good: "text-success-text", gold: "text-gold-text", danger: "text-danger" };
const toneBadge: Record<Tone, string> = { muted: "bg-sand text-body", good: "bg-success-soft text-success-text", gold: "bg-peach text-gold-text", danger: "bg-danger-soft text-danger" };

export const card = cn(panel, "p-5 sm:p-6");
/** A quieter box inside a card. */
export const inset = "rounded-xl border border-line bg-card";

export function Badge({ tone = "muted", icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium", toneBadge[tone])}>
      {Icon ? <Icon aria-hidden="true" className="size-3" /> : null}
      {children}
    </span>
  );
}

const tileSize = { sm: "size-8 rounded-lg [&>svg]:size-4", md: "size-10 rounded-xl [&>svg]:size-[18px]", lg: "size-12 rounded-xl [&>svg]:size-[22px]" };

/** The landing page's icon tile: gold-brown icon on peach. */
export function IconTile({ icon: Icon, size = "sm", className }: { icon: LucideIcon; size?: keyof typeof tileSize; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center", tileSize[size], className ?? "bg-peach text-gold-text")}>
      <Icon />
    </span>
  );
}

export function SectionTitle({ icon, title, id, right }: { icon: LucideIcon; title: string; id?: string; right?: React.ReactNode }) {
  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <h3 id={id} className="flex min-w-0 items-center gap-2.5 text-lg font-medium leading-tight">
        <IconTile icon={icon} /> <span className="min-w-0">{title}</span>
      </h3>
      {right}
    </div>
  );
}

/** Page heading: icon tile, serif title, one line under it. */
export function PageHead({ icon, title, text, right, children }: { icon: LucideIcon; title: string; text?: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div>
      {children}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <IconTile icon={icon} size="lg" />
          <div className="min-w-0">
            <h2 className="text-2xl font-medium leading-tight sm:text-[1.75rem]">{title}</h2>
            {text ? <p className="mt-0.5 text-sm text-muted">{text}</p> : null}
          </div>
        </div>
        {right}
      </div>
    </div>
  );
}

/** One number. `feature` is the ink card, as on the landing page: at most one in a row, for the number that matters most. */
export function Kpi({ label, value, note, tone = "muted", icon, feature }: { label: string; value: string; note?: string; tone?: Tone; icon?: LucideIcon; feature?: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-2xl border p-4 sm:p-5", feature ? "border-ink bg-ink text-white" : "border-line bg-white")}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("min-w-0 pt-1 text-[13px] leading-snug", feature ? "text-white/80" : "text-muted")}>{label}</p>
        {icon ? <IconTile icon={icon} className={feature ? "bg-white/10 text-gold" : undefined} /> : null}
      </div>
      <p className="mt-2 truncate font-display text-[1.375rem] leading-tight sm:text-[1.75rem]" title={value}>
        {value}
      </p>
      {note ? <p className={cn("mt-1.5 text-xs", feature ? (tone === "muted" ? "text-white/70" : "text-gold") : toneText[tone])}>{note}</p> : null}
    </div>
  );
}

export type TabOption<T extends string> = { id: T; label: string; count?: number; icon?: LucideIcon };

/** Tab bar: a soft track with the open tab as a white tile. Scrolls sideways on phones. */
export function Tabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly TabOption<T>[]; onChange: (v: T) => void }) {
  return (
    <div className="-mx-1 max-w-full overflow-x-auto px-1 py-0.5">
      <div role="radiogroup" aria-label={label} className="inline-flex gap-1 rounded-xl border border-line bg-white/60 p-1">
        {options.map(({ id, label: text, count, icon: Icon }) => {
          const on = value === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(id)}
              className={cn("inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors sm:h-8", focusRing, on ? "bg-peach text-ink" : "text-muted hover:text-ink")}
            >
              {Icon ? <Icon aria-hidden="true" className={cn("size-4", on && "text-gold-text")} /> : null}
              {text}
              {count !== undefined ? <span className={cn("rounded-md px-1.5 text-[11px] leading-[18px] tabular-nums", on ? "bg-white text-ink" : "bg-sand text-muted")}>{count}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Small grid / list switch. */
export function ViewToggle<T extends string>({ value, options, onChange }: { value: T; options: readonly { id: T; label: string; icon: LucideIcon }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label="Layout" className="inline-flex shrink-0 gap-0.5 rounded-xl border border-line bg-white p-0.5">
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          aria-label={label}
          title={label}
          onClick={() => onChange(id)}
          className={cn("flex size-9 items-center justify-center rounded-lg transition-colors sm:size-[30px]", focusRing, value === id ? "bg-peach text-gold-text" : "text-muted hover:text-ink")}
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      ))}
    </div>
  );
}

/* ---------- Filters ---------- */

/**
 * The one row of filters above a list: search, dropdowns, layout. It says how many are left and, once a filter is on,
 * offers to clear them all.
 */
export function FilterBar({ label, shown, total, onClear, children }: { label: string; shown: number; total: number; onClear?: () => void; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {children}
      <span className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
        <span aria-live="polite" className="px-1 text-xs tabular-nums text-muted">
          {shown} of {total}
        </span>
        {onClear ? (
          <button type="button" onClick={onClear} className={cn("inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gold-text hover:bg-peach sm:h-8", focusRing)}>
            <X aria-hidden="true" className="size-3.5" /> Clear filters
          </button>
        ) : null}
      </span>
    </div>
  );
}

export function SearchBox({ label, placeholder, value, onChange, className = "min-w-44 flex-1 max-sm:w-full max-sm:flex-none", focusTarget }: { label: string; placeholder: string; value: string; onChange: (v: string) => void; className?: string; /** Takes the focus when a link jumps to its section. */ focusTarget?: boolean }) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input type="search" data-first-field={focusTarget ? "" : undefined} className={cn(input, "pl-9")} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** One filter. `any` is the "no filter" choice; anything else tints the button, so a filter that is on is easy to see. */
export function FilterSelect({ label, icon: Icon, value, any, options, optionIcon, onChange }: { label: string; icon: LucideIcon; value: string; any: string; options: readonly string[]; optionIcon?: (o: string) => LucideIcon; onChange: (v: string) => void }) {
  const icons = optionIcon
    ? Object.fromEntries(
        options.map((o) => {
          const I = optionIcon(o);
          return [o, <I key={o} aria-hidden="true" className="size-4" />];
        }),
      )
    : undefined;
  return (
    <div className="shrink-0 grow sm:min-w-40 sm:grow-0">
      <Dropdown label={label} hideLabel compact lead={<Icon aria-hidden="true" className="size-4" />} active={value !== any} value={value} options={[any, ...options]} icons={icons} onChange={(v) => onChange(v || any)} />
    </div>
  );
}

/** Sort order. The first option is the default. */
export function SortSelect({ value, options, onChange }: { value: string; options: readonly string[]; onChange: (v: string) => void }) {
  return <FilterSelect label="Sort by" icon={ArrowUpDown} value={value} any={options[0]} options={options.slice(1)} onChange={onChange} />;
}

/* ---------- Empty ---------- */

/** What a section says when it has nothing in it, with the one thing to do about it. */
export function Empty({ icon, art, title, text, children }: { icon: LucideIcon; art?: IllustrationName; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-rule bg-white p-8 text-center sm:p-10">
      {art ? <Illustration name={art} className="max-w-[180px]" sizes="180px" /> : <IconTile icon={icon} size="lg" />}
      <div>
        <p className="font-display text-xl">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}

/* ---------- Charts ---------- */

export function EmptyChart({ label }: { label: string }) {
  return <div className="flex h-full min-h-20 items-center justify-center rounded-xl border border-dashed border-rule px-4 text-center text-xs text-muted">{label}</div>;
}

/** Monthly bars in one brand colour. Hover a bar for its figure; the full list is read out to screen readers. */
export function MiniBars({ data, format, tone, className = "h-24" }: { data: { label: string; value: number }[]; format: (n: number) => string; tone: "gold" | "ink"; className?: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <ul className={cn("flex items-end gap-1.5 border-b border-line sm:gap-2", className)}>
        {data.map((d, i) => (
          <li key={i} className="group relative flex h-full flex-1 items-end justify-center">
            <span className="sr-only">
              {d.label}: {format(d.value)}
            </span>
            <span aria-hidden="true" className={cn("w-full max-w-7 rounded-t transition-opacity group-hover:opacity-75", tone === "gold" ? "bg-gold" : "bg-ink")} style={{ height: `${d.value ? Math.max(5, (d.value / max) * 100) : 1}%` }} />
            <span aria-hidden="true" className="pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] text-white group-hover:block">
              {format(d.value)}
            </span>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="mt-2 flex gap-1.5 text-[11px] text-muted sm:gap-2">
        {data.map((d, i) => (
          <span key={i} className="min-w-0 flex-1 text-center">
            {/* Twelve names don't fit on a phone: every second one is enough to read the axis. */}
            <span className={cn(data.length > 8 && i % 2 === 0 && "max-sm:hidden")}>{d.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Gold line with a soft fill. `label` says what it shows in words. With `points`, moving over the chart shows the
 * nearest month and its figure.
 */
export function Sparkline({ data, label, points }: { data: number[]; label: string; points?: { name: string; text: string }[] }) {
  const [at, setAt] = useState<number | null>(null);
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  // A little room under the lowest point, so a small change isn't drawn as a crash.
  const floor = min - (max - min) * 0.35;
  const range = max - floor || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 240, 76 - ((v - floor) / range) * 70]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const hit = points && at !== null && at < data.length ? at : null;
  return (
    <div
      className="relative h-full w-full"
      onPointerMove={(e) => {
        if (!points) return;
        const r = e.currentTarget.getBoundingClientRect();
        setAt(Math.min(data.length - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (data.length - 1)))));
      }}
      onPointerLeave={() => setAt(null)}
    >
      <svg role="img" aria-label={label} viewBox="0 0 240 80" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id="ps-spark" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L240,80 L0,80 Z`} fill="url(#ps-spark)" />
        <path d={line} fill="none" stroke="var(--gold)" strokeWidth="2.25" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {hit !== null && points ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${(pts[hit][0] / 240) * 100}%` }}>
          <span className="absolute inset-y-0 border-l border-dashed border-rule" />
          <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-gold" style={{ top: `${(pts[hit][1] / 80) * 100}%` }} />
          <span className={cn("absolute -top-3 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white", hit > data.length / 2 ? "right-2" : "left-2")}>
            <span className="font-semibold">{points[hit].text}</span> <span className="text-white/70">{points[hit].name}</span>
          </span>
        </span>
      ) : null}
    </div>
  );
}

/* ---------- Popup ---------- */

const LEAVE_MS = 180;

/**
 * The app's one popup: icon tile, serif title, scrolling body and a button row that stays in view. Render it only
 * while it is open. Escape, the cross and a click outside close it, and the focus goes back to where it was.
 */
export function Modal({ icon, title, text, size = "md", bare, footer, onClose, children }: { icon: LucideIcon; title: string; text?: string; size?: "md" | "lg"; /** The body draws its own heading and padding. */ bare?: boolean; footer?: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  /** True while React takes the popup away, so that isn't read as the person closing it. */
  const ours = useRef(false);
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    ours.current = false;
    if (!d.open) d.showModal();
    d.focus();
    return () => {
      ours.current = true;
      d.close();
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(onClose, LEAVE_MS);
    return () => window.clearTimeout(t);
    // Leaving happens once; a new onClose must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      data-leaving={leaving ? "" : undefined}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return; // a file picker inside was cancelled
        e.preventDefault();
        setLeaving(true);
      }}
      onClose={(e) => {
        if (!ours.current && !e.currentTarget.open) onClose();
      }}
      className="ps-modal fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-left text-base font-normal text-ink outline-none"
    >
      <div
        className="ps-modal-scrim flex h-full items-end justify-center bg-ink/40 backdrop-blur-[3px] sm:items-center sm:p-6"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setLeaving(true);
        }}
      >
        <div className={cn("ps-modal-card relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_32px_80px_-24px_rgb(27_31_38/0.45)] sm:max-h-full sm:rounded-3xl", size === "lg" ? "sm:max-w-4xl" : "sm:max-w-lg")}>
          <button type="button" aria-label="Close" onClick={() => setLeaving(true)} className={cn("absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink sm:right-4 sm:top-4", focusRing)}>
            <X aria-hidden="true" className="size-5" />
          </button>
          {bare ? (
            <>
              <h2 id={`${id}-title`} className="sr-only">
                {title}
              </h2>
              {children}
            </>
          ) : (
            <>
              <div className="flex shrink-0 items-center gap-3.5 px-5 pb-4 pr-14 pt-5 sm:px-7 sm:pt-7">
                <IconTile icon={icon} size="lg" />
                <div className="min-w-0">
                  <h2 id={`${id}-title`} className="text-xl font-medium leading-tight sm:text-2xl">
                    {title}
                  </h2>
                  {text ? <p className="mt-0.5 text-sm text-muted">{text}</p> : null}
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7">{children}</div>
              {footer ? <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-card px-5 py-3.5 sm:px-7">{footer}</div> : null}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

/* ---------- Fill a form from a sentence ---------- */

/** One line at the top of a form: describe the record in your own words and the fields below are filled in. */
export function AiFill({ example, onFill }: { example: string; onFill: (note: string) => void }) {
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const fill = () => {
    if (!note.trim()) return;
    onFill(note);
    setDone(true);
  };
  return (
    <div className="rounded-xl bg-peach/50 p-3 sm:col-span-full">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Describe it and we fill in the form</span>
          <Sparkles aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gold-text" />
          <input
            className={cn(input, "pl-9")}
            placeholder={`Describe it, e.g. ${example}`}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setDone(false);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // Enter fills the form, it doesn't save it
              fill();
            }}
          />
        </label>
        <button type="button" className={btnOutline("md")} disabled={!note.trim()} onClick={fill}>
          Fill in
        </button>
      </div>
      <p aria-live="polite" className={cn("text-xs text-gold-text", done && "mt-2")}>
        {done ? "Filled in below. Check it before you save." : ""}
      </p>
    </div>
  );
}

/** Quiet text link, top right of a card. */
export const moreLink = cn("inline-flex items-center gap-1 rounded-sm text-[13px] font-medium text-ink underline decoration-gold decoration-[1.5px] underline-offset-4 hover:decoration-ink", focusRing);

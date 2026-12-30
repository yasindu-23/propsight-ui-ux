"use client";

import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing, label as labelCls } from "@/lib/ui";

/**
 * Selectable card. Radio (single choice) or checkbox (many).
 * The selected state never changes the card's size (border width stays the same), and the check sits
 * in its own column so it can't cover the label.
 */
export function ChoiceCard({
  role,
  checked,
  onToggle,
  title,
  text,
  icon,
  disabled,
  className,
  large,
  compact,
}: {
  role: "radio" | "checkbox";
  checked: boolean;
  onToggle: () => void;
  title: string;
  text?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  /** Roomier card for steps with only a few big choices. */
  large?: boolean;
  /** Tighter card for long lists that must fit on one screen (goals). */
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "ps-press flex w-full items-center rounded-[var(--radius)] border text-left",
        large ? "gap-4 px-5 py-6" : compact ? "gap-3 px-3.5 py-2" : "gap-3.5 px-4 py-3.5",
        focusRing,
        // Selected = peach fill + gold tick, no orange border (owner). The border stays grey either way.
        checked ? "border-line bg-peach/70" : "border-line bg-white hover:border-rule",
        disabled && "cursor-not-allowed opacity-50 hover:border-line",
        className,
      )}
    >
      {/* One type and icon scale for every card in onboarding: 40px tile, 20px icon, 16px title, 14px text.
          Card text is never bold (owner): the tick and the fill show the choice. */}
      {icon ? (
        <span className={cn("flex shrink-0 items-center justify-center rounded-[var(--radius)] [&>svg]:size-5", compact ? "size-9" : "size-10", checked ? "bg-white text-gold-text" : "bg-card text-ink")}>
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-base font-normal leading-snug text-ink">{title}</span>
        {text ? <span className="mt-0.5 block text-sm leading-snug text-muted">{text}</span> : null}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center border transition-colors",
          role === "radio" ? "rounded-full" : "rounded-[4px]",
          checked ? "border-gold bg-gold text-ink" : "border-rule bg-white",
        )}
      >
        {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

/** On/off switch with a real label and an "On"/"Off" word, so the state never depends on colour alone. */
export function Switch({
  checked,
  onChange,
  label,
  text,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  text?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-[15px] font-semibold text-ink">
          {label}
        </label>
        {text ? <p className="mt-0.5 text-sm text-muted">{text}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn("group inline-flex shrink-0 items-center gap-2 rounded-full", focusRing, "disabled:opacity-50")}
      >
        <span className={cn("w-7 text-right text-xs font-semibold", checked ? "text-gold-text" : "text-muted")}>{checked ? "On" : "Off"}</span>
        <span
          className={cn(
            "relative h-7 w-12 rounded-full border transition-colors duration-150",
            checked ? "border-gold bg-gold" : "border-rule bg-paper",
          )}
        >
          <span
            className={cn(
              "absolute left-0.5 top-0.5 size-[22px] rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none",
              checked ? "translate-x-5" : "translate-x-0",
            )}
          />
        </span>
      </button>
    </div>
  );
}

/** − 2 + number control. */
export function Stepper({ label, value, onChange, min = 0, max = 20 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const btn = cn("ps-btn flex size-10 items-center justify-center rounded-[var(--radius)] border border-line bg-white text-ink hover:border-rule disabled:opacity-40", focusRing);
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <output aria-live="polite" aria-label={label} className="w-8 text-center text-lg font-semibold tabular-nums">
          {value}
        </output>
        <button type="button" className={btn} aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Labelled single choice. Renders the styled Dropdown, so every dropdown in the app looks the same (owner, 19 Dec 2026). */
export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  optional,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  placeholder?: string;
  optional?: boolean;
  error?: string;
  id?: string;
}) {
  return <Dropdown label={label} value={value} onChange={onChange} options={options} placeholder={placeholder} optional={optional} error={error} />;
}

/**
 * Styled single-choice dropdown (a native <select> list cannot be styled).
 * Button + listbox: arrow keys, Home/End, Enter/Space to pick, Escape or a click outside to close.
 * The list is fixed-positioned so a scroll area cannot clip it, and opens upwards when there is
 * no room below (this sits near the bottom of a step).
 */
export function Dropdown({
  label,
  value,
  onChange,
  options,
  icons,
  placeholder = "Choose one",
  optional,
  error,
  hideLabel,
  compact,
  lead,
  active: on,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  /** Icon at the start of the button, for filters. */
  lead?: React.ReactNode;
  /** A filter that is on: the button is tinted. */
  active?: boolean;
  icons?: Record<string, React.ReactNode>;
  placeholder?: string;
  optional?: boolean;
  error?: string;
  /** Label for screen readers only (e.g. a dropdown inside a list row). */
  hideLabel?: boolean;
  /** Shorter button (36px) for use inside list rows. */
  compact?: boolean;
}) {
  const id = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; up: boolean; maxH: number; host: Element } | null>(null);

  function place() {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const listH = Math.min(320, options.length * 44 + 12);
    const up = window.innerHeight - r.bottom < listH + 16 && r.top > window.innerHeight - r.bottom;
    // Never taller than the room on the chosen side, so the list stays fully on screen.
    const maxH = Math.min(320, (up ? r.top : window.innerHeight - r.bottom) - 16);
    // A narrow button (e.g. State) still gets a list wide enough to read.
    const width = Math.max(r.width, 176);
    const left = Math.min(r.left, window.innerWidth - width - 8);
    // The signed-in app has its own colours and corners, so its lists open inside it (in a popup, inside the popup).
    const host = btnRef.current?.closest(".ps-app dialog, .ps-app") ?? document.body;
    setPos(
      up
        ? { left, width, bottom: window.innerHeight - r.top + 6, up, maxH, host }
        : { left, width, top: r.bottom + 6, up, maxH, host },
    );
  }

  function show() {
    setActive(Math.max(0, options.indexOf(value)));
    place();
    setOpen(true);
  }

  function pick(o: string) {
    onChange(o === value ? "" : o);
    setOpen(false);
    btnRef.current?.focus();
  }

  useLayoutEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!listRef.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false);
    };
    const close = () => setOpen(false);
    // Scrolling the page closes the list; scrolling inside the list itself does not.
    const onScroll = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("resize", close);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("resize", close);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  useEffect(() => {
    // Keep the highlighted option visible by moving only the list, never the page behind it.
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!open || !list || !item) return;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop - 6;
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight + 6;
  }, [open, active]);

  function onListKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (e.key === "ArrowDown") setActive((a) => Math.min(last, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") pick(options[active]);
    else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      if (e.key === "Escape") btnRef.current?.focus();
      return;
    } else return;
    e.preventDefault();
  }

  return (
    <div>
      <span id={`${id}-label`} className={hideLabel ? "sr-only" : labelCls}>
        {label} {optional ? <span className="font-normal text-muted">(optional)</span> : null}
      </span>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        data-active={on || undefined}
        aria-expanded={open}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-[var(--radius)] border text-left",
          compact ? "h-9 px-3 text-sm" : "h-11 px-3.5 text-base sm:text-[15px]",
          "transition-[border-color,box-shadow] hover:border-rule focus-visible:border-rule focus-visible:outline-none",
          open ? "border-rule" : error ? "border-danger" : on ? "border-gold/60" : "border-line",
          on && "bg-peach/60",
        )}
      >
        {value && icons?.[value] ? <span className={on ? "text-gold-text" : "text-ink"}>{icons[value]}</span> : lead ? <span className={on ? "text-gold-text" : "text-muted"}>{lead}</span> : null}
        <span id={`${id}-value`} className={cn("min-w-0 flex-1 truncate", value ? "text-ink" : "text-muted/80")}>
          {value || placeholder}
        </span>
        <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted transition-transform duration-200", open && "rotate-180")} />
      </button>
      {/* Portalled out of the step: the step's slide-in animation leaves a transform on an ancestor, which would
          make "position: fixed" relative to that ancestor instead of the screen. */}
      {open && pos ? createPortal(
        <ul
          ref={listRef}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={`${id}-o${active}`}
          onKeyDown={onListKey}
          style={{ position: "fixed", left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
          className={cn(
            "z-50 overflow-y-auto overscroll-contain rounded-[var(--radius)] border border-line bg-white p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18)] focus:outline-none",
            pos.up ? "ps-menu-up" : "ps-menu-down",
          )}
        >
          {options.map((o, i) => {
            const selected = o === value;
            return (
              <li
                key={o}
                id={`${id}-o${i}`}
                data-i={i}
                role="option"
                aria-selected={selected}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(o)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[var(--radius)] px-3 text-[15px] transition-colors",
                  i === active ? "bg-peach/70 text-ink" : "text-body",
                  selected && "text-ink",
                )}
              >
                {icons?.[o] ? (
                  <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-[var(--radius)]", i === active ? "bg-white text-ink" : "bg-card text-ink")}>
                    {icons[o]}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">{o}</span>
                {selected ? <Check aria-hidden="true" className="size-4 shrink-0 text-gold-text" strokeWidth={3} /> : null}
              </li>
            );
          })}
        </ul>,
        pos.host,
      ) : null}
      {error ? <p id={`${id}-error`} className="mt-1 text-xs font-medium text-danger">{error}</p> : null}
    </div>
  );
}

/** Labelled text input with optional "(optional)" marker and inline error. */
export function TextField({
  label,
  optional,
  error,
  id: idProp,
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; optional?: boolean; error?: string }) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <div className={className}>
      <label htmlFor={id} className={labelCls}>
        {label} {optional ? <span className="font-normal text-muted">(optional)</span> : null}
      </label>
      <input
        id={id}
        className="h-11 w-full rounded-[var(--radius)] border border-line bg-white px-3.5 text-base text-ink transition-[border-color,box-shadow] placeholder:text-muted/70 focus-visible:border-rule focus-visible:outline-none aria-[invalid=true]:border-danger read-only:bg-card read-only:text-muted sm:text-[15px]"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        {...rest}
      />
      {error ? (
        <p id={`${id}-err`} className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Small status chip. */
export function Chip({ tone = "neutral", children }: { tone?: "neutral" | "gold" | "success" | "warning" | "danger" | "ink"; children: React.ReactNode }) {
  const tones = {
    neutral: "bg-card text-ink border-line",
    gold: "bg-peach text-gold-text border-transparent",
    success: "bg-success-soft text-success-text border-transparent",
    warning: "bg-warning-soft text-[#7a4300] border-transparent",
    danger: "bg-danger-soft text-danger border-transparent",
    ink: "bg-ink text-white border-transparent",
  };
  return <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius)] border px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

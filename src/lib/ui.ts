// Shared class strings. Rule: only ONE `btnGold` per screen; everything else is ink or outline.

const base =
  "ps-btn inline-flex select-none items-center justify-center gap-2 rounded-[var(--radius)] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const sizes = {
  md: "h-11 px-5 text-[15px]",
  lg: "h-13 px-7 text-base",
  sm: "h-9 px-4 text-sm",
};

type Size = keyof typeof sizes;

/** Gold with ink text (7.6:1 contrast). The one main CTA per screen. Lifts on hover, presses on tap (globals.css `.ps-btn`). */
export const btnGold = (size: Size = "md") => `${base} ${sizes[size]} ps-btn-gold bg-gold text-ink hover:bg-gold-hover`;
export const btnInk = (size: Size = "md") => `${base} ${sizes[size]} ps-btn-ink bg-ink text-white hover:bg-ink-soft`;
export const btnOutline = (size: Size = "md") =>
  `${base} ${sizes[size]} ps-btn-outline border border-line bg-white text-ink hover:border-rule`;

/** Soft gold: the main action inside a row, where a full gold button on every row would shout. */
export const btnSoft = (size: Size = "md") => `${base} ${sizes[size]} bg-peach text-gold-text hover:bg-gold/35`;

export const link =
  "font-semibold text-gold-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 rounded-sm";

export const container = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

export const input =
  "h-11 w-full rounded-[var(--radius)] border border-line bg-white px-3.5 text-base text-ink sm:text-[15px] placeholder:text-muted/70 transition-[border-color,box-shadow] focus-visible:border-rule focus-visible:outline-none aria-[invalid=true]:border-danger";

/** One h2 size for section headings across pages. */
export const h2 = "text-[clamp(1.75rem,4vw,2.6rem)] font-semibold leading-tight";

export const label = "mb-1.5 block text-sm font-semibold text-ink";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export const select = `${input} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%236a7079' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")] bg-[length:16px] bg-[right_0.85rem_center] bg-no-repeat pr-10`;

export const textarea =
  "min-h-24 w-full rounded-[var(--radius)] border border-line bg-white px-3.5 py-2.5 text-base text-ink sm:text-[15px] placeholder:text-muted/70 transition-[border-color,box-shadow] focus-visible:border-rule focus-visible:outline-none";

/** Quiet text button (Skip, Back, Edit). */
export const btnGhost = (size: Size = "md") =>
  `${base} ${sizes[size]} bg-transparent text-ink hover:bg-ink/5`;

/** White panel used across the app. */
export const panel = "ps-panel rounded-[var(--radius)] border border-line bg-white";

export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2";

/** Put on a trailing arrow icon inside a button: it nudges forward on hover. */
export const arrowNudge = "ps-arrow";
/** Put on a leading back-arrow icon inside a button: it nudges back on hover. */
export const arrowBack = "ps-arrow ps-arrow-back";
/** Tappable cards and chips: a gentle press. */
export const press = "ps-press";

/** Square outline button for a single icon (Back arrow). Phones 52px, larger screens 44px. */
export const btnOutlineIcon = `${base} ps-btn-outline size-13 shrink-0 border border-line bg-white p-0 text-ink hover:border-rule md:size-11`;

/** Home sections (20 Dec 2026): one frame for every vector picture, so every illustration has the same size. */
export const artFrame = "flex h-56 items-center justify-center rounded-[var(--radius)] bg-sand p-6 sm:h-64";

"use client";

import { useSyncExternalStore } from "react";
import { sampleRecords, type SampleSet } from "@/content/dummy-data";
import { TOTAL_STEPS } from "@/content/onboarding";

/**
 * Demo app state (frontend only, no backend).
 * Kept in localStorage under a versioned key, so a signed-in user stays signed in for days
 * and onboarding resumes where they left it. Read it with `useApp()`, change it with `update()`.
 */

export type Country = "AU" | "US";
export type Intention = "owner-occupier" | "investor" | "portfolio" | "agent" | "manager";

export type Property = {
  country: Country;
  street: string;
  suburb: string;
  state: string;
  postcode: string;
  type: string;
  beds: number;
  baths: number;
  cars: number;
  value: number | null;
};

/** A property added after the first one (the first lives in `property`, id "main"). */
export type ExtraProperty = Property & { id: string };

/*
 * Records can belong to any property. `propertyId` is optional: records saved before
 * more than one property existed have none, and belong to the first property ("main").
 */
type Owned = {
  id: string;
  propertyId?: string;
  /** From src/content/dummy-data.ts, not entered by the user. Editing a record makes it theirs. */
  sample?: boolean;
};
export type DocItem = Owned & { name: string; kind: string; size: number };
export type PhotoItem = Owned & { name: string; src: string | null; album?: "Annual" | "Maintenance" };
export type ComplianceItem = Owned & { title: string; kind: string; checked: string; renews: string };
export type Priority = "High" | "Medium" | "Low";
/** priority is optional so tasks saved before it existed still load (they count as Medium). */
export type TaskItem = Owned & { title: string; category: string; due: string; done: boolean; priority?: Priority };
export type AreaReport = { id: string; propertyId: string; date: string; topics: string[]; auto: boolean };
/** Repairs. `issues` holds the open ones, `repairHistory` the finished ones. */
export type IssueItem = Owned & { title: string; notes: string; priority?: Priority; status?: "Open" | "Scheduled" | "Done"; trade?: string; date?: string; cost?: number };
export type Quote = Owned & { title: string; trade: string; amount: number; date: string; status: "Waiting" | "Accepted" | "Declined" };
/** One line of income or expense. */
export type Txn = Owned & { kind: "income" | "expense"; what: string; category: string; amount: number; date: string };
export type Loan = Owned & { lender: string; original: number; balance: number; rate: number; repayment: number; started: string };
export type Tenant = Owned & { name: string; email: string; phone: string; rent: number; bond: number; start: string; ends: string; status: "Current" | "Past"; notes: string };
export type Member = Owned & { name: string; email: string; role: string; status: "Active" | "Invited" };

export type AppState = {
  v: 2;
  /** Which step list this save uses (7 steps since 22 Dec 2026); older saves get their step numbers moved once. */
  flow: 7;
  session: { email: string; since: number } | null;
  welcomeSeen: boolean;
  /** Furthest onboarding step reached (1–7). */
  step: number;
  /** Steps the user filled in (green tick in the step row). */
  completed: number[];
  /** Optional steps the user skipped for later (coloured dot, no tick). */
  skipped: number[];
  setupDone: boolean;
  intention: Intention | null;
  goals: string[];
  heardFrom: string;
  /** Their own words when heardFrom is "Other". */
  heardOther: string;
  /** The friend's referral link when heardFrom is a friend or family member. */
  referral: string;
  property: Property | null;
  /** More properties, added from the sidebar switcher. */
  extraProperties: ExtraProperty[];
  /** The property the sidebar shows sections for. */
  activePropertyId: string;
  /** Features the user has opened since they unlocked (their "New" label goes away). */
  seenFeatures: string[];
  /** Area intelligence reports generated so far: property id → ISO date of the first one. */
  areaReports: Record<string, string>;
  /** Every area report made, newest first, with the topics it covered (so old ones can be opened again). */
  areaHistory: AreaReport[];
  profile: { name: string; dial: string; phone: string; whatsapp: boolean; photo: string | null };
  accountant: { name: string; email: string; firm: string; invited: boolean };
  documents: DocItem[];
  photos: PhotoItem[];
  compliance: ComplianceItem[];
  tasks: TaskItem[];
  issues: IssueItem[];
  repairHistory: IssueItem[];
  quotes: Quote[];
  transactions: Txn[];
  loans: Loan[];
  tenants: Tenant[];
  team: Member[];
  /** Properties whose empty sections were already filled with sample records (it happens once each). */
  sampledFor: string[];
  /** The user removed the sample records: never add them again. */
  samplesOff: boolean;
  intelligence: { on: boolean; topics: string[]; frequency: string };
  connected: string[];
  welcomeReminder: boolean;
  twoFactor: boolean;
  checklistHidden: boolean;
  /** The AI report has been shown on the dashboard (it opens full screen once, right after setup). */
  reportSeen: boolean;
  /** First dashboard visit after the report: the how-it-works film, then the invite, then never again. */
  intro: "video" | "invite" | "done";
};

const KEY = "propsights-demo:v2";
/** Older demo saves. Removed on first load so every account starts fresh (cleared 18 Dec 2026). */
const OLD_KEYS = ["propsights-demo:v1", "propsights-demo:v1:email"];

export const emptyState = (): AppState => ({
  v: 2,
  flow: 7,
  session: null,
  welcomeSeen: false,
  step: 1,
  completed: [],
  skipped: [],
  setupDone: false,
  intention: null,
  goals: [],
  heardFrom: "",
  heardOther: "",
  referral: "",
  property: null,
  extraProperties: [],
  activePropertyId: "main",
  seenFeatures: [],
  areaReports: {},
  areaHistory: [],
  profile: { name: "", dial: "+61", phone: "", whatsapp: false, photo: null },
  accountant: { name: "", email: "", firm: "", invited: false },
  documents: [],
  photos: [],
  compliance: [],
  tasks: [],
  issues: [],
  repairHistory: [],
  quotes: [],
  transactions: [],
  loans: [],
  tenants: [],
  team: [],
  sampledFor: [],
  samplesOff: false,
  intelligence: { on: false, topics: [], frequency: "Monthly" },
  connected: [],
  welcomeReminder: true,
  twoFactor: false,
  checklistHidden: false,
  reportSeen: false,
  intro: "video",
});

let current: AppState | null = null;
const listeners = new Set<() => void>();

function read(): AppState {
  if (current) return current;
  try {
    OLD_KEYS.forEach((k) => window.localStorage.removeItem(k));
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<AppState>) : null;
    // Unknown or old versions start fresh instead of crashing.
    current = parsed && parsed.v === 2 ? { ...emptyState(), ...parsed } : emptyState();
    // Older saves: area intelligence was the last step (8, then 6) and is now 7; the removed steps are dropped.
    // They continue at step 6 at most, so the new "How did you hear about us?" step is not missed.
    if (parsed && parsed.flow !== 7) {
      const area = (parsed.flow as number | undefined) === 6 ? 6 : 8;
      const move = (l: number[]) => l.filter((x) => x < 6 || x === area).map((x) => (x === area ? 7 : x));
      current = { ...current, flow: 7, completed: move(current.completed), skipped: move(current.skipped), step: Math.min(current.step, 6) };
    }
    current = { ...current, step: Math.min(current.step, TOTAL_STEPS) };
  } catch {
    current = emptyState();
  }
  return current;
}

function write(next: AppState) {
  current = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): keep working in memory.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    current = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Current state, or `null` during the server render and the first client paint (show a skeleton then). */
export function useApp(): AppState | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function update(change: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const s = read();
  write({ ...s, ...(typeof change === "function" ? change(s) : change) });
}

export function getState() {
  return read();
}

/** Sign in. A different email starts a fresh demo account. */
export function signIn(email: string) {
  const s = read();
  const same = s.session?.email === email || lastEmail() === email;
  const base = same ? s : emptyState();
  write({ ...base, session: { email, since: Date.now() } });
  rememberEmail(email);
}

/** Sign up always starts a fresh account. */
export function signUp(email: string) {
  write({ ...emptyState(), session: { email, since: Date.now() } });
  rememberEmail(email);
}

/** Signing out keeps the data, so signing in again with the same email restores it. */
export function signOut() {
  write({ ...read(), session: null });
}

export function resetDemo() {
  write(emptyState());
}

export function accountExists(email: string) {
  return lastEmail() === email && read().setupDone;
}

function rememberEmail(email: string) {
  try {
    window.localStorage.setItem(KEY + ":email", email);
  } catch {}
}
function lastEmail() {
  try {
    return window.localStorage.getItem(KEY + ":email");
  } catch {
    return null;
  }
}

/** Where a signed-in user belongs right now. */
export function homeFor(s: AppState) {
  if (s.setupDone) return "/dashboard";
  if (!s.welcomeSeen) return "/welcome";
  return `/onboarding/${s.step}`;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- Formatting: one date and money format everywhere ---------- */

const dateFmt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" });

/** "2027-01-15" → "15 Jan 2027". */
export function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return Number.isNaN(d.getTime()) ? iso : dateFmt.format(d);
}

/** Always shows the currency, so A$ and US$ are never confused. */
export function formatMoney(value: number | null, country: Country = "AU") {
  if (value == null) return "Not set";
  return (country === "AU" ? "A$" : "US$") + Math.round(value).toLocaleString(country === "AU" ? "en-AU" : "en-US");
}

export function initials(name: string, email = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length) return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
  return (email[0] ?? "?").toUpperCase();
}

export const firstName = (s: AppState) => s.profile.name.trim().split(/\s+/)[0] || "there";

/** The user's own referral link (demo). */
export function inviteLink(s: AppState) {
  const code = ((s.session?.email ?? "PROPS").replace(/[^a-z]/gi, "").slice(0, 5) || "PROPS").toUpperCase() + "26";
  return `https://propsights.com.au/?ref=${code}`;
}

export const addressLine = (p: Property) => `${p.street}, ${p.suburb} ${p.state} ${p.postcode}`;

/* ---------- Several properties ---------- */

export const MAIN_PROPERTY = "main";

/** Every property, first one first, each with its id. */
export function allProperties(s: AppState): ExtraProperty[] {
  return [...(s.property ? [{ ...s.property, id: MAIN_PROPERTY }] : []), ...s.extraProperties];
}

export function getProperty(s: AppState, id: string): ExtraProperty | null {
  return allProperties(s).find((p) => p.id === id) ?? null;
}

/** Records that belong to one property (records without a propertyId belong to the first). */
export function ofProperty<T extends { propertyId?: string }>(list: T[], id: string): T[] {
  return list.filter((x) => (x.propertyId ?? MAIN_PROPERTY) === id);
}

/** Saves a property: the first one lives in `property`, the rest in `extraProperties`. */
export function saveProperty(id: string, p: Property) {
  update((s) =>
    id === MAIN_PROPERTY || !s.property
      ? { property: p }
      : { extraProperties: s.extraProperties.some((x) => x.id === id) ? s.extraProperties.map((x) => (x.id === id ? { ...p, id } : x)) : [...s.extraProperties, { ...p, id }] },
  );
}

/** Removes an added property and its records (the first property can't be removed). */
export function removeProperty(id: string) {
  if (id === MAIN_PROPERTY) return;
  update((s) => ({
    ...mapRecords(s, (l) => l.filter((x) => x.propertyId !== id)),
    sampledFor: s.sampledFor.filter((x) => x !== id),
    extraProperties: s.extraProperties.filter((x) => x.id !== id),
    activePropertyId: s.activePropertyId === id ? MAIN_PROPERTY : s.activePropertyId,
  }));
}

/* ---------- Sample records (src/content/dummy-data.ts) ---------- */

const RECORDS = ["transactions", "loans", "tenants", "issues", "repairHistory", "quotes", "compliance", "documents", "photos", "tasks", "team"] as const satisfies readonly (keyof SampleSet)[];
type Lists = Record<(typeof RECORDS)[number], Owned[]>;

/** Runs the same change over every record list. */
function mapRecords(s: AppState, change: (list: Owned[], key: (typeof RECORDS)[number]) => Owned[]): SampleSet {
  return Object.fromEntries(RECORDS.map((k) => [k, change(s[k], k)])) as Lists as SampleSet;
}

export const needsSamples = (s: AppState) => s.setupDone && !s.samplesOff && allProperties(s).some((p) => !s.sampledFor.includes(p.id));
export const hasSamples = (s: AppState) => RECORDS.some((k) => s[k].some((x) => x.sample));

/** Fills only the sections the user left empty, once per property. What they entered is never changed. */
export function fillSamples(valueOf: (p: ExtraProperty) => number) {
  update((s) => {
    const fresh = allProperties(s).filter((p) => !s.sampledFor.includes(p.id));
    const sets = fresh.map((p) => ({ id: p.id, set: sampleRecords(p, valueOf(p)) }));
    return {
      ...mapRecords(s, (list, key) => sets.reduce((all, { id, set }) => (ofProperty(list, id).length ? all : [...all, ...set[key]]), list)),
      sampledFor: [...s.sampledFor, ...fresh.map((p) => p.id)],
    };
  });
}

/** Removes every sample record and keeps the user's own. */
export function removeSamples() {
  update((s) => ({ ...mapRecords(s, (l) => l.filter((x) => !x.sample)), samplesOff: true }));
}

/** The state with the user's own records only (the AI report says what they gave us, so samples don't count). */
export function ownRecords(s: AppState): AppState {
  return { ...s, ...mapRecords(s, (l) => l.filter((x) => !x.sample)) };
}

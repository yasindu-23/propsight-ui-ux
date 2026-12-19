"use client";

import { useSyncExternalStore } from "react";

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

export type DocItem = { id: string; name: string; kind: string; size: number };
export type PhotoItem = { id: string; name: string; src: string | null };
export type ComplianceItem = { id: string; title: string; kind: string; checked: string; renews: string };
export type TaskItem = { id: string; title: string; category: string; due: string; done: boolean };
export type IssueItem = { id: string; title: string; notes: string };

export type AppState = {
  v: 2;
  session: { email: string; since: number } | null;
  welcomeSeen: boolean;
  /** Furthest onboarding step reached (1–9). */
  step: number;
  /** Steps the user filled in (green tick in the step row). */
  completed: number[];
  /** Optional steps the user skipped for later (coloured dot, no tick). */
  skipped: number[];
  setupDone: boolean;
  intention: Intention | null;
  goals: string[];
  heardFrom: string;
  property: Property | null;
  profile: { name: string; dial: string; phone: string; whatsapp: boolean; photo: string | null };
  accountant: { name: string; email: string; firm: string; invited: boolean };
  documents: DocItem[];
  photos: PhotoItem[];
  compliance: ComplianceItem[];
  tasks: TaskItem[];
  issues: IssueItem[];
  intelligence: { on: boolean; topics: string[]; frequency: string };
  connected: string[];
  welcomeReminder: boolean;
  twoFactor: boolean;
  checklistHidden: boolean;
};

const KEY = "propsights-demo:v2";
/** Older demo saves. Removed on first load so every account starts fresh (cleared 18 Dec 2026). */
const OLD_KEYS = ["propsights-demo:v1", "propsights-demo:v1:email"];

export const emptyState = (): AppState => ({
  v: 2,
  session: null,
  welcomeSeen: false,
  step: 1,
  completed: [],
  skipped: [],
  setupDone: false,
  intention: null,
  goals: [],
  heardFrom: "",
  property: null,
  profile: { name: "", dial: "+61", phone: "", whatsapp: false, photo: null },
  accountant: { name: "", email: "", firm: "", invited: false },
  documents: [],
  photos: [],
  compliance: [],
  tasks: [],
  issues: [],
  intelligence: { on: false, topics: [], frequency: "Monthly" },
  connected: [],
  welcomeReminder: true,
  twoFactor: false,
  checklistHidden: false,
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

export const addressLine = (p: Property) => `${p.street}, ${p.suburb} ${p.state} ${p.postcode}`;

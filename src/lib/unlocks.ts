import {
  Bell,
  Building2,
  FileText,
  Gift,
  HelpCircle,
  ImageIcon,
  Inbox,
  LayoutDashboard,
  LineChart,
  ListTodo,
  MapPin,
  MessageSquare,
  Plug,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  UserRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { TOTAL_STEPS } from "@/content/onboarding";
import type { AppState } from "./app-store";

/*
 * Features unlock a few at a time (owner, 19 Dec 2026: "a new user must not be confused; give features bit by bit").
 * Progressive disclosure: day one shows only what creates value straight away; each next level opens after one
 * clear action, so the menu grows with the user instead of showing 20 items on the first visit (Hick's law).
 * Pages stay reachable by URL; locking only decides what the menu shows.
 */

export type Level = 1 | 2 | 3 | 4;

export type Feature = {
  id: string;
  label: string;
  icon: LucideIcon;
  level: Level;
  /** Account-wide page… */
  href?: string;
  /** …or a section of the selected property (its tab id). */
  tab?: string;
};

/** Account-wide menu, in order. Alerts live on the bell, Report a problem in Help: each thing has one home. */
export const MAIN_FEATURES: Feature[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, level: 1, href: "/dashboard" },
  { id: "tasks", label: "Tasks", icon: ListTodo, level: 1, href: "/tasks" },
  { id: "assistant", label: "AI assistant", icon: Sparkles, level: 2, href: "/assistant" },
  { id: "messages", label: "Messages", icon: MessageSquare, level: 2, href: "/messages" },
];

/** The selected property's sections (same ids as the property page tabs). */
export const PROPERTY_FEATURES: Feature[] = [
  { id: "p-overview", label: "Overview", icon: Building2, level: 1, tab: "overview" },
  { id: "p-documents", label: "Documents", icon: FileText, level: 1, tab: "documents" },
  { id: "p-maintenance", label: "Repairs", icon: Wrench, level: 1, tab: "maintenance" },
  { id: "p-compliance", label: "Safety checks", icon: ShieldCheck, level: 1, tab: "compliance" },
  { id: "p-financials", label: "Money", icon: Wallet, level: 2, tab: "financials" },
  { id: "p-tenants", label: "Tenants", icon: UserRound, level: 2, tab: "tenants" },
  { id: "p-gallery", label: "Photos", icon: ImageIcon, level: 2, tab: "gallery" },
  { id: "p-team", label: "Team", icon: Users, level: 2, tab: "team" },
  { id: "p-insights", label: "Insights", icon: LineChart, level: 3, tab: "insights" },
  { id: "p-area", label: "Area intelligence", icon: MapPin, level: 3, tab: "area" },
];

/** Tools that help but aren't needed on day one. */
export const MORE_FEATURES: Feature[] = [
  { id: "integrations", label: "Integrations", icon: Plug, level: 1, href: "/integrations" },
  { id: "invest", label: "Invest", icon: TrendingUp, level: 3, href: "/invest" },
  { id: "ai-inbox", label: "AI inbox", icon: Inbox, level: 4, href: "/ai-inbox" },
  { id: "referrals", label: "Invite a friend", icon: Gift, level: 2, href: "/referrals" },
  { id: "help", label: "Help", icon: HelpCircle, level: 1, href: "/help" },
];

export const ALERTS_ICON = Bell;

/*
 * Each property section is its own page, as on staging: /properties/{id}/compliance.
 * Overview is the property's main page (/properties/{id}).
 */
const SLUGS: Record<string, string> = { area: "area-intelligence" };
export const sectionHref = (pid: string, tab: string) => (tab === "overview" ? `/properties/${pid}` : `/properties/${pid}/${SLUGS[tab] ?? tab}`);
export const tabFromSlug = (slug: string | undefined) => (!slug ? "overview" : (Object.entries(SLUGS).find(([, v]) => v === slug)?.[0] ?? slug));

const hasRecord = (s: AppState) => s.documents.length + s.tasks.length + s.issues.length + s.compliance.length + s.photos.length > 0;

/** The highest level this user has reached. */
export function levelOf(s: AppState): Level {
  if (!s.setupDone) return 1;
  if (!hasRecord(s) && !s.intelligence.on) return 2;
  if (!s.connected.length) return 3;
  return 4;
}

export const isUnlocked = (s: AppState, f: Feature) => f.level <= levelOf(s);
export const isNew = (s: AppState, f: Feature) => f.level > 1 && isUnlocked(s, f) && !s.seenFeatures.includes(f.id);

/** What the next level needs, as one action with one link. Null when everything is open. */
export function nextUnlock(s: AppState, propertyHref: string) {
  const level = levelOf(s);
  if (level === 4) return null;
  const all = [...MAIN_FEATURES, ...PROPERTY_FEATURES, ...MORE_FEATURES];
  const opens = all.filter((f) => f.level === level + 1).map((f) => f.label);
  const step =
    level === 1
      ? { action: "Finish setup", why: "It takes a few minutes.", href: `/onboarding/${Math.min(s.step, TOTAL_STEPS)}` }
      : level === 2
        ? { action: "Add your first record", why: "A document, repair or safety check.", href: `${propertyHref}/documents` }
        : { action: "Connect one app", why: "Email, accounting, calendar or storage.", href: "/integrations" };
  return { level, next: (level + 1) as Level, opens, ...step };
}

/** Count of features open out of all, for the progress line. */
export function unlockProgress(s: AppState) {
  const all = [...MAIN_FEATURES, ...PROPERTY_FEATURES, ...MORE_FEATURES];
  return { open: all.filter((f) => isUnlocked(s, f)).length, total: all.length };
}

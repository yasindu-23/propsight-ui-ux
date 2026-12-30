import { BarChart3, Bell, Bot, Building2, Check, Cloud, DollarSign, FileText, Gift, Globe, Home, ImageIcon, LifeBuoy, LineChart, Mail, ShieldCheck, Sparkles, UserCheck, Users, Wrench, type LucideIcon } from "lucide-react";
import { TOTAL_STEPS } from "@/content/onboarding";
import { MAIN_PROPERTY, ownRecords, type AppState } from "./app-store";

/*
 * Staging's navigation (owner, 30 Dec 2026): same items, order, names and icons, all visible from day one.
 * The sidebar, the header trail and the page headings all read from here, so a page is called the same everywhere.
 */

export type NavItem = { href: string; label: string; icon: LucideIcon; blurb?: string };

/** `blurb`: the line under the page heading. Pages without one have their own header. */
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/assistant", label: "AI Workspace", icon: Bot },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/tasks", label: "Tasks", icon: Check, blurb: "Everything to do across your properties, grouped by type." },
  { href: "/alerts", label: "Alerts", icon: Bell, blurb: "Renewals, due tasks and repairs that need you." },
  { href: "/messages", label: "Messages", icon: Mail, blurb: "Talk to the people who help with your property." },
  { href: "/ai-inbox", label: "AI Inbox", icon: Sparkles, blurb: "Forward bills and notices. They're read and filed for you." },
  { href: "/invest", label: "Invest", icon: LineChart, blurb: "Pick a goal, say what matters, then compare suburbs." },
  { href: "/integrations", label: "Integrations", icon: Cloud, blurb: "Link the apps you already use." },
  { href: "/referrals", label: "Invite a friend", icon: Gift },
  { href: "/help", label: "Help", icon: LifeBuoy, blurb: "Find a quick guide, report a problem or talk to our team." },
];

export type PropertyTab = "overview" | "financials" | "tenants" | "maintenance" | "compliance" | "documents" | "gallery" | "team" | "insights" | "area";

export const PROPERTY_NAV: { tab: PropertyTab; label: string; icon: LucideIcon }[] = [
  { tab: "overview", label: "Overview", icon: Home },
  { tab: "financials", label: "Financials", icon: DollarSign },
  { tab: "tenants", label: "Tenants", icon: UserCheck },
  { tab: "maintenance", label: "Maintenance", icon: Wrench },
  { tab: "compliance", label: "Compliance", icon: ShieldCheck },
  { tab: "documents", label: "Documents", icon: FileText },
  { tab: "gallery", label: "Gallery", icon: ImageIcon },
  { tab: "team", label: "Team", icon: Users },
  { tab: "insights", label: "Insights", icon: BarChart3 },
  { tab: "area", label: "Area Intelligence", icon: Globe },
];

/* Each section is its own page, as on staging: /properties/{id}/compliance. Overview is /properties/{id}. */
const slug = (tab: PropertyTab) => (tab === "area" ? "area-intelligence" : tab);
export const sectionHref = (pid: string, tab: PropertyTab) => (tab === "overview" ? `/properties/${pid}` : `/properties/${pid}/${slug(tab)}`);
export const tabFromSlug = (s: string | undefined): PropertyTab => PROPERTY_NAV.find((n) => slug(n.tab) === s)?.tab ?? "overview";

/** The three things that finish an account. Sample records don't count as the user's first record. */
export function setupSteps(s: AppState) {
  const mine = ownRecords(s);
  const hasRecord = [mine.documents, mine.tasks, mine.issues, mine.compliance, mine.photos, mine.transactions, mine.tenants].some((l) => l.length);
  return [
    { label: "Finish setup", button: "Continue setup", text: "It takes a few minutes.", href: `/onboarding/${Math.min(s.step, TOTAL_STEPS)}`, done: s.setupDone },
    { label: "Add your first record", button: "Add a record", text: "A document, repair or safety check.", href: sectionHref(s.activePropertyId || MAIN_PROPERTY, "documents"), done: hasRecord },
    { label: "Connect one app", button: "Connect an app", text: "Email, accounting, calendar or storage.", href: "/integrations", done: s.connected.length > 0 },
  ];
}

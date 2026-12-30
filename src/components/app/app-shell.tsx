"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Bell, Bug, Building2, Check, ChevronDown, ChevronRight, Clock, Gift, Lightbulb, LogOut, Mail, Menu, PlusCircle, RotateCcw, User, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { MAIN_PROPERTY, allProperties, fillSamples, getProperty, hasSamples, initials, needsSamples, removeSamples, resetDemo, signOut, update, useApp, type AppState } from "@/lib/app-store";
import { attentionItems } from "@/lib/attention";
import { valueOf } from "@/lib/figures";
import { NAV, PROPERTY_NAV, sectionHref, setupSteps, tabFromSlug } from "@/lib/nav";
import { cn, focusRing } from "@/lib/ui";

import { PROPERTY_ID } from "@/lib/constants";
import { appSerif } from "./app-font";
import { ChatWidget } from "./chat-widget";
import { PageHead } from "./kit";
import { tidy } from "./steps/report-personal";
export { PROPERTY_ID };

/**
 * Signed-in app frame, laid out like staging: sidebar, header with a trail, trial strip, page heading.
 * The header title always names the page you're on (staging always said "Portfolio Overview").
 * `.ps-app` (globals.css) gives everything inside it staging's cream look; the landing and setup pages keep theirs.
 */
export function AppShell({
  title,
  skeleton,
  fill,
  children,
}: {
  title: string;
  /** Chat pages: the content fills the screen below the header, so the page itself never scrolls. */
  fill?: boolean;
  skeleton: React.ReactNode;
  children: (s: AppState) => React.ReactNode;
}) {
  const s = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    if (s && !s.session) router.replace("/login");
  }, [s, router]);

  // New account (or a new property): fill the sections the user left empty from src/content/dummy-data.ts.
  const empty = !!s?.session && needsSamples(s);
  useLayoutEffect(() => {
    if (empty) fillSamples(valueOf);
  }, [empty]);

  // Close the mobile drawer on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setDrawer(false);
  }

  if (!s || !s.session) return <>{skeleton}</>;

  const sidebar = <Sidebar s={s} pathname={pathname} />;
  const onProperty = pathname.startsWith("/properties/") && pathname !== "/properties/new";
  const [, , rawId = "", section] = pathname.split("/");
  const property = onProperty ? getProperty(s, decodeURIComponent(rawId)) : null;
  const sectionLabel = PROPERTY_NAV.find((n) => n.tab === tabFromSlug(section))!.label;
  const head = NAV.find((n) => n.href === pathname && n.blurb);
  const trail = property ? [tidy(property.street), sectionLabel] : [pathname === "/dashboard" ? "Overview" : title];

  return (
    <div className={cn("ps-app flex bg-card", appSerif.variable, fill ? "h-dvh overflow-hidden" : "min-h-dvh")}>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-line bg-card lg:block">{sidebar}</aside>

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] overscroll-contain bg-card shadow-xl">
            <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className={cn("absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-lg", focusRing)}>
              <X aria-hidden="true" className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-card px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)} className={cn("-ml-1 flex size-10 shrink-0 items-center justify-center rounded-lg lg:hidden", focusRing)}>
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <div className="min-w-0">
              <nav aria-label="Where you are" className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                <Link href={property ? "/properties" : "/dashboard"} className={cn("rounded-sm hover:text-ink", focusRing)}>
                  Portfolio
                </Link>
                {trail.map((t, i) => (
                  <span key={t + i} className={cn("flex min-w-0 items-center gap-1.5", i < trail.length - 1 && "max-sm:hidden")}>
                    <ChevronRight aria-hidden="true" className="size-3 shrink-0" />
                    {property && i === 0 ? (
                      <Link href={sectionHref(property.id, "overview")} className={cn("truncate rounded-sm hover:text-ink", focusRing)}>
                        {t}
                      </Link>
                    ) : (
                      <span className="truncate text-ink">{t}</span>
                    )}
                  </span>
                ))}
              </nav>
              <div className="mt-0.5 flex items-center gap-3">
                <h1 className="truncate text-base font-semibold">{property ? `${tidy(property.street)} · ${sectionLabel}` : pathname === "/dashboard" ? "Portfolio Overview" : title}</h1>
                <Link href="/help#guides" className={cn("hidden shrink-0 items-center gap-1 rounded-sm text-xs text-muted hover:text-gold-text md:inline-flex", focusRing)}>
                  <Lightbulb aria-hidden="true" className="size-3.5" /> Guide me
                </Link>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/referrals" className={cn("hidden h-8 items-center gap-1.5 rounded-lg bg-peach px-3 text-xs font-medium text-gold-text hover:bg-gold/20 xl:inline-flex", focusRing)}>
              <Gift aria-hidden="true" className="size-3.5" /> Invite &amp; earn 200 AI questions
            </Link>
            <SetupPill s={s} />
            {s.setupDone ? (
              <Link href="/messages" aria-label="Messages" title="Messages" className={cn(headerIcon, "max-sm:hidden")}>
                <Mail aria-hidden="true" className="size-4" />
              </Link>
            ) : null}
            <AlertsButton s={s} />
            <Link href="/help#report" aria-label="Report a problem" title="Report a problem" className={cn(headerIcon, "max-sm:hidden")}>
              <Bug aria-hidden="true" className="size-4" />
            </Link>
            <AccountMenu s={s} />
          </div>
        </header>
        <TrialStrip s={s} />
        <main
          id="main"
          className={cn("mx-auto w-full flex-1 px-4 pt-5 sm:px-6 sm:pt-6", head ? "max-w-5xl" : "max-w-[1240px]", fill ? "flex min-h-0 flex-col pb-4 sm:pb-6" : "pb-24")}
        >
          {head ? (
            <div className="mb-5 shrink-0">
              <PageHead icon={head.icon} title={head.label} text={head.blurb}>
                <Link href="/dashboard" className={cn("mb-2 inline-flex items-center gap-1 rounded-sm text-xs text-muted hover:text-ink", focusRing)}>
                  <ArrowLeft aria-hidden="true" className="size-3.5" /> Back to dashboard
                </Link>
              </PageHead>
            </div>
          ) : null}
          {children(s)}
        </main>
        {/* Staging's chat bot, on every page once the AI is unlocked (the two chat pages don't need a second chat). */}
        {s.setupDone && pathname !== "/assistant" && pathname !== "/messages" ? <ChatWidget s={s} /> : null}
      </div>
    </div>
  );
}

/** Header icon buttons: small, white, softly rounded, as on staging. */
const headerIcon = cn("relative flex size-10 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-rule hover:text-ink sm:size-8", focusRing);

/** Staging's setup pill: how far along, and the next step. Gone once all three are done. */
function SetupPill({ s }: { s: AppState }) {
  const list = setupSteps(s);
  const next = list.find((x) => !x.done);
  if (!next) return null;
  const done = list.filter((x) => x.done).length;
  return (
    <Link href={next.href} className={cn("hidden h-8 items-center gap-2 rounded-full border border-line bg-white pl-1.5 pr-3 text-xs font-medium hover:border-rule md:inline-flex", focusRing)}>
      <svg aria-hidden="true" viewBox="0 0 36 36" className="size-5 -rotate-90" fill="none" strokeWidth="5">
        <circle cx="18" cy="18" r="15" stroke="var(--paper)" />
        <circle cx="18" cy="18" r="15" stroke="var(--gold)" strokeLinecap="round" pathLength={list.length} strokeDasharray={`${done} ${list.length}`} opacity={done ? 1 : 0} />
      </svg>
      {next.button}
      <span className="sr-only">
        , {done} of {list.length} setup steps done
      </span>
    </Link>
  );
}

/** Under the header: days left in the trial, and a way to clear the sample records while there are any. */
function TrialStrip({ s }: { s: AppState }) {
  const samples = hasSamples(s);
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-line bg-gold/5 px-4 py-2 text-xs sm:px-6 sm:text-sm">
      <span className="flex items-center gap-2">
        <Clock aria-hidden="true" className="size-4 text-gold" /> Free trial · 14 days left
      </span>
      {samples ? (
        <span className="order-last w-full text-xs text-muted md:order-none md:w-auto">
          Sample records fill the parts you skipped.{" "}
          <button type="button" onClick={removeSamples} className={cn("rounded-sm font-medium text-gold-text underline-offset-4 hover:underline", focusRing)}>
            Remove them
          </button>
        </span>
      ) : null}
      <Link href="/plans" className={cn("inline-flex h-8 items-center rounded-lg border border-line bg-white px-3 text-xs font-medium hover:border-rule sm:h-7", focusRing)}>
        Choose a plan
      </Link>
    </div>
  );
}

const navItem = (active: boolean) =>
  cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 text-sm transition-colors lg:py-2", focusRing, active ? "bg-gold/10 font-medium text-gold-text" : "text-muted hover:bg-paper/70 hover:text-ink");

/** Staging's sidebar: portfolio pages, then the chosen property's sections, then who is signed in. */
function Sidebar({ s, pathname }: { s: AppState; pathname: string }) {
  const props = allProperties(s);
  const onProperty = pathname.startsWith("/properties/") && pathname !== "/properties/new";
  const routeId = onProperty ? decodeURIComponent(pathname.split("/")[2] ?? "") : "";
  const activeId = props.some((p) => p.id === routeId) ? routeId : props.some((p) => p.id === s.activePropertyId) ? s.activePropertyId : (props[0]?.id ?? MAIN_PROPERTY);
  const currentTab = onProperty && routeId === activeId ? tabFromSlug(pathname.split("/")[3]) : "";

  // Each page mounts its own sidebar, so keep the menu's scroll position across pages
  // (picking a section lower down must not jump the menu back to the top).
  const navRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    el.scrollTop = Number(sessionStorage.getItem("ps-nav-scroll") ?? 0);
    const save = () => sessionStorage.setItem("ps-nav-scroll", String(el.scrollTop));
    el.addEventListener("scroll", save, { passive: true });
    return () => el.removeEventListener("scroll", save);
  }, []);

  return (
    <div ref={navRef} className="h-full overflow-y-auto overscroll-contain p-4">
      <div className="flex h-10 items-center px-2">
        <Logo href="/dashboard" size="sm" />
      </div>
      <nav aria-label="Portfolio" className="mt-4">
        <ul className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link href={href} aria-current={pathname === href ? "page" : undefined} className={navItem(active)}>
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6">
        <p id="nav-property" className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
          Property
        </p>
        {props.length ? (
          <>
            <PropertySwitcher s={s} activeId={activeId} pathname={pathname} />
            <nav aria-labelledby="nav-property" className="mt-3">
              <ul className="space-y-1">
                {PROPERTY_NAV.map(({ tab, label, icon: Icon }) => (
                  <li key={tab}>
                    <Link href={sectionHref(activeId, tab)} aria-current={currentTab === tab ? "page" : undefined} className={navItem(currentTab === tab)}>
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        ) : (
          <Link href="/properties/new" className={cn("flex h-10 items-center gap-2 rounded-lg border border-dashed border-rule px-2.5 text-sm font-medium text-gold-text hover:bg-white", focusRing)}>
            <PlusCircle aria-hidden="true" className="size-4" /> Add your property
          </Link>
        )}
      </div>

      <Link href="/profile" className={cn("mt-6 flex items-center gap-2 rounded-xl border border-line bg-white p-3 hover:border-rule", focusRing)}>
        <Avatar s={s} />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-medium">{s.profile.name ? tidy(s.profile.name) : "Your profile"}</span>
          <span className="block text-xs text-muted">
            {props.length} {props.length === 1 ? "property" : "properties"}
          </span>
        </span>
      </Link>
    </div>
  );
}

function Avatar({ s }: { s: AppState }) {
  return s.profile.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={s.profile.photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-peach text-xs font-semibold text-gold-text">{initials(s.profile.name, s.session?.email ?? "")}</span>
  );
}

/** Staging's property switcher: All properties, each property (tick on the chosen one), + Add property. */
function PropertySwitcher({ s, activeId, pathname }: { s: AppState; activeId: string; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const props = allProperties(s);
  const active = props.find((p) => p.id === activeId) ?? props[0];

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const row = cn("flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-paper/60 lg:py-2", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0");

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn("flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-white px-2.5 py-2 text-left text-sm hover:border-gold/50", focusRing)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-gold/10 text-gold-text">
            <Building2 aria-hidden="true" className="size-3.5" />
          </span>
          <span className="truncate">{tidy(active.street)}</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
        <span className="sr-only">Change property</span>
      </button>
      {open ? (
        <div role="menu" className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-line bg-white shadow-lg">
          <Link role="menuitem" href="/properties" className={cn(row, "text-muted")}>
            All properties (portfolio)
          </Link>
          <ul className="max-h-60 overflow-y-auto border-y border-line">
            {props.map((p) => (
              <li key={p.id}>
                <Link role="menuitem" href={sectionHref(p.id, "overview")} onClick={() => update({ activePropertyId: p.id })} className={row}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{tidy(p.street)}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {tidy(p.suburb)} {p.state}
                    </span>
                  </span>
                  {p.id === active.id ? <Check aria-label="Selected" className="size-3.5 shrink-0 text-gold-text" /> : null}
                </Link>
              </li>
            ))}
          </ul>
          <Link role="menuitem" href="/properties/new" className={cn(row, "justify-start text-gold-text")}>
            <PlusCircle aria-hidden="true" className="size-3.5" /> Add property
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function AlertsButton({ s }: { s: AppState }) {
  const count = attentionItems(s).length;
  return (
    <Link
      href="/alerts"
      aria-label={`Alerts, ${count} open`}
      title="Alerts"
      className={headerIcon}
    >
      <Bell aria-hidden="true" className="size-4" />
      {count ? (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold leading-4 text-white"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}

function AccountMenu({ s }: { s: AppState }) {
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const email = s.session?.email ?? "";

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  if (!open && confirmReset) setConfirmReset(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = cn(
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-card",
    focusRing,
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn("flex items-center rounded-full", focusRing)}
      >
        <Avatar s={s} />
        <span className="sr-only">Account menu</span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-12 z-40 w-64 rounded-[var(--radius)] border border-line bg-white p-1.5 shadow-[0_16px_40px_-20px_rgba(27,31,38,0.45)]"
        >
          <div className="border-b border-line px-3 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold">
              {s.profile.name ? tidy(s.profile.name) : "Your account"}
            </p>
            <p className="truncate text-xs text-muted" title={email}>
              {email}
            </p>
          </div>
          <div className="pt-1.5">
            <Link role="menuitem" href="/profile" className={item}>
              <User aria-hidden="true" className="size-4 text-muted" /> Your
              profile
            </Link>
            <button
              role="menuitem"
              type="button"
              className={item}
              onClick={() => {
                // Wipes everything, so it asks twice instead of acting on one click.
                if (!confirmReset) return setConfirmReset(true);
                resetDemo();
                router.push("/signup");
              }}
            >
              <RotateCcw
                aria-hidden="true"
                className={cn(
                  "size-4",
                  confirmReset ? "text-danger" : "text-muted",
                )}
              />
              {confirmReset ? (
                <span className="font-semibold text-danger">
                  Click again to erase all demo data
                </span>
              ) : (
                "Reset demo"
              )}
            </button>
            <button
              role="menuitem"
              type="button"
              className={item}
              onClick={() => {
                signOut();
                router.push("/login");
              }}
            >
              <LogOut aria-hidden="true" className="size-4 text-muted" /> Sign
              out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

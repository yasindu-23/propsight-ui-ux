"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bell, Building2, Check, ChevronDown, ChevronsUpDown, LogOut, Menu, MessageSquare, Plus, RotateCcw, User, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { MAIN_PROPERTY, allProperties, initials, ofProperty, resetDemo, signOut, update, useApp, type AppState } from "@/lib/app-store";
import { MAIN_FEATURES, MORE_FEATURES, PROPERTY_FEATURES, isNew, isUnlocked, sectionHref, tabFromSlug, type Feature } from "@/lib/unlocks";
import { cn, focusRing } from "@/lib/ui";

import { PROPERTY_ID } from "@/lib/constants";
import { tidy } from "./steps/report-personal";
export { PROPERTY_ID };

/** Signed-in app frame. The header title always names the page you're on (staging always said "Portfolio Overview"). */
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


  // Close the mobile drawer on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setDrawer(false);
  }

  if (!s || !s.session) return <>{skeleton}</>;

  const sidebar = <Sidebar s={s} pathname={pathname} />;

  return (
    <div className={cn("flex bg-card", fill ? "h-dvh overflow-hidden" : "min-h-dvh")}>
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 border-r border-line bg-white lg:block">
        {sidebar}
      </aside>

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setDrawer(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] overscroll-contain bg-white shadow-xl">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawer(false)}
              className={cn(
                "absolute right-3 top-3 flex size-10 items-center justify-center rounded-lg",
                focusRing,
              )}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-8">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
            className={cn(
              "-ml-1 flex size-10 items-center justify-center rounded-lg lg:hidden",
              focusRing,
            )}
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-xl sm:text-2xl">
            {title}
          </h1>
          {/* One home for each thing: Messages and Invite are in the menu, Report a problem is in Help. */}
          <AlertsButton s={s} />
          <AccountMenu s={s} />
        </header>
        <main
          id="main"
          className={cn("mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 sm:px-8 sm:pt-8", fill ? "flex min-h-0 flex-col pb-4 sm:pb-6" : "pb-24")}
        >
          {children(s)}
        </main>
        {/* Staging's chat button: quick way into the AI assistant from any page (once it's unlocked). */}
        {s.setupDone && pathname !== "/assistant" && pathname !== "/messages" ? (
          <Link
            href="/assistant"
            aria-label="Ask Propsights AI"
            className={cn(
              "fixed bottom-5 right-5 z-30 flex size-14 items-center justify-center rounded-[var(--radius)] bg-ink text-white hover:bg-ink-soft print:hidden",
              focusRing,
            )}
          >
            <MessageSquare aria-hidden="true" className="size-6" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/*
 * Sidebar (owner, 19 Dec 2026): three clear groups, each thing once.
 * 1. Your account: Dashboard, Tasks, AI assistant, Messages.
 * 2. Property: a switcher (all properties, each property, + Add property) and the chosen property's sections.
 * 3. More: Integrations, Invest, AI inbox, Invite a friend, Help.
 * Locked features stay out of the menu; one "Unlocks next" card says the single action that opens them.
 */
function Sidebar({ s, pathname }: { s: AppState; pathname: string }) {
  const props = allProperties(s);
  const onProperty = pathname.startsWith("/properties/") && pathname !== "/properties/new";
  const routeId = onProperty ? decodeURIComponent(pathname.split("/")[2] ?? "") : "";
  const activeId = props.some((p) => p.id === routeId) ? routeId : props.some((p) => p.id === s.activePropertyId) ? s.activePropertyId : (props[0]?.id ?? MAIN_PROPERTY);

  // The section is in the path now (/properties/{id}/compliance).
  const currentTab = onProperty && routeId === activeId ? tabFromSlug(pathname.split("/")[3]) : "";

  // Each page mounts its own sidebar, so keep the menu's scroll position across pages
  // (picking a section lower down must not jump the menu back to the top).
  const navRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    el.scrollTop = Number(sessionStorage.getItem("ps-nav-scroll") ?? 0);
    const save = () => sessionStorage.setItem("ps-nav-scroll", String(el.scrollTop));
    el.addEventListener("scroll", save, { passive: true });
    return () => el.removeEventListener("scroll", save);
  }, []);

  const seen = (f: Feature) => {
    if (isNew(s, f)) update((st) => ({ seenFeatures: [...st.seenFeatures, f.id] }));
  };

  const item = (f: Feature, active: boolean, href: string, onClick?: (e: React.MouseEvent) => void) => {
    const Icon = f.icon;
    return (
      <li key={f.id}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          onClick={(e) => {
            seen(f);
            onClick?.(e);
          }}
          className={cn(
            "flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors",
            focusRing,
            active ? "bg-peach/60 font-medium text-ink" : "text-body hover:bg-card hover:text-ink",
          )}
        >
          <Icon aria-hidden="true" className={cn("size-[18px] shrink-0", active ? "text-gold-text" : "text-muted")} />
          <span className="flex-1 truncate">{f.label}</span>
          {isNew(s, f) ? <span className="rounded-full bg-gold px-1.5 text-[11px] font-bold leading-[18px] text-ink">New</span> : null}
        </Link>
      </li>
    );
  };

  const group = (label: string, list: Feature[], render: (f: Feature) => React.ReactNode) => {
    const open = list.filter((f) => isUnlocked(s, f));
    if (!open.length) return null;
    return (
      <div className="px-3 py-2">
        {label ? <p className="px-3 pb-1 pt-2 text-[13px] font-semibold text-body">{label}</p> : null}
        <ul className="space-y-0.5">{open.map(render)}</ul>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Logo href="/dashboard" size="sm" />
      </div>
      <nav ref={navRef} aria-label="App" className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        {group("", MAIN_FEATURES, (f) => item(f, pathname === f.href || pathname.startsWith(f.href + "/"), f.href!))}

        <div className="mx-3 my-1 border-t border-line" />
        <div className="px-3 py-2">
          <p className="px-3 pb-1.5 pt-2 text-[13px] font-semibold text-body">Property</p>
          {props.length ? (
            <PropertySwitcher s={s} activeId={activeId} pathname={pathname} />
          ) : (
            <Link href="/properties/new" className={cn("flex h-10 items-center gap-2 rounded-lg border border-dashed border-rule px-3 text-[15px] font-semibold text-gold-text hover:bg-card", focusRing)}>
              <Plus aria-hidden="true" className="size-4" /> Add your property
            </Link>
          )}
        </div>
        {props.length
          ? group("", PROPERTY_FEATURES, (f) =>
              item(f, currentTab === f.tab, sectionHref(activeId, f.tab!)),
            )
          : null}

        <div className="mx-3 my-1 border-t border-line" />
        {group("More", MORE_FEATURES, (f) => item(f, pathname === f.href, f.href!))}

      </nav>
      <div className="shrink-0 border-t border-line px-5 py-3 text-[13px] text-body">
        Free trial: 14 days left.{" "}
        <Link href="/plans" className="font-semibold text-gold-text underline-offset-4 hover:underline">
          See plans
        </Link>
      </div>
    </div>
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

  const photo = (id: string) => ofProperty(s.photos, id).find((x) => x.src)?.src;
  const thumb = (id: string, size = "size-8") => (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius)] bg-peach text-gold-text", size)}>
      {photo(id) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo(id)!} alt="" className="size-full object-cover" />
      ) : (
        <Building2 aria-hidden="true" className="size-4" />
      )}
    </span>
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn("flex w-full items-center gap-2.5 rounded-lg border border-line bg-white px-2.5 py-2 text-left hover:border-rule", focusRing)}
      >
        {thumb(active.id)}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{tidy(active.street)}</span>
          <span className="block truncate text-[13px] text-body">
            {tidy(active.suburb)} {active.state}
          </span>
        </span>
        <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <span className="sr-only">Change property</span>
      </button>
      {open ? (
        <div role="menu" className="absolute inset-x-0 top-full z-40 mt-1 rounded-[var(--radius)] border border-line bg-white p-1.5 shadow-[0_16px_40px_-20px_rgba(27,31,38,0.45)]">
          <Link role="menuitem" href="/properties" className={cn("flex items-center rounded-lg px-2.5 py-2 text-sm text-body hover:bg-card", focusRing)}>
            All properties ({props.length})
          </Link>
          <div className="my-1 border-t border-line" />
          <ul className="max-h-60 overflow-y-auto">
            {props.map((p) => (
              <li key={p.id}>
                <Link
                  role="menuitem"
                  href={`/properties/${p.id}`}
                  onClick={() => update({ activePropertyId: p.id })}
                  className={cn("flex items-center gap-2.5 rounded-lg px-2.5 py-2 hover:bg-card", focusRing)}
                >
                  {thumb(p.id, "size-7")}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{tidy(p.street)}</span>
                    <span className="block truncate text-[13px] text-body">
                      {tidy(p.suburb)} {p.state}
                    </span>
                  </span>
                  {p.id === active.id ? <Check aria-hidden="true" className="size-4 text-gold-text" /> : null}
                </Link>
              </li>
            ))}
          </ul>
          <div className="my-1 border-t border-line" />
          <Link role="menuitem" href="/properties/new" className={cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-gold-text hover:bg-card", focusRing)}>
            <Plus aria-hidden="true" className="size-4" /> Add property
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function AlertsButton({ s }: { s: AppState }) {
  const count = s.tasks.filter((t) => !t.done).length + s.issues.length;
  return (
    <Link
      href="/alerts"
      aria-label={`Alerts, ${count} open`}
      className={cn(
        "relative flex size-10 items-center justify-center rounded-full text-body hover:bg-card",
        focusRing,
      )}
    >
      <Bell aria-hidden="true" className="size-5" />
      {count ? (
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-4 text-ink"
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
        className={cn(
          "flex items-center gap-2 rounded-[var(--radius)] py-1 pl-1 pr-2 hover:bg-card",
          focusRing,
        )}
      >
        {s.profile.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={s.profile.photo}
            alt=""
            className="size-8 rounded-full object-cover"
          />
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
            {initials(s.profile.name, email)}
          </span>
        )}
        <span className="hidden max-w-[140px] truncate text-sm font-semibold sm:block">
          {s.profile.name ? tidy(s.profile.name) : email}
        </span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted" />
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

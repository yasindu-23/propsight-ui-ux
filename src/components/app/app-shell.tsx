"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Building2,
  ChevronDown,
  HelpCircle,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  MessageSquare,
  Plug,
  RotateCcw,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { initials, resetDemo, signOut, useApp, type AppState } from "@/lib/app-store";
import { cn, focusRing } from "@/lib/ui";

import { PROPERTY_ID } from "@/lib/constants";
export { PROPERTY_ID };

export const appNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/assistant", label: "AI assistant", icon: Sparkles },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/help", label: "Help", icon: HelpCircle },
] as const;

/** Signed-in app frame. The header title always names the page you're on (staging always said "Portfolio Overview"). */
export function AppShell({ title, skeleton, children }: { title: string; skeleton: React.ReactNode; children: (s: AppState) => React.ReactNode }) {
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

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" size="sm" />
      </div>
      <nav aria-label="App" className="flex-1 overflow-y-auto px-3 py-3">
        <ul className="space-y-0.5">
          {appNav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors",
                    focusRing,
                    active ? "bg-peach/60 text-ink" : "text-body hover:bg-card hover:text-ink",
                  )}
                >
                  <Icon aria-hidden="true" className={cn("size-[18px]", active ? "text-gold-text" : "text-muted")} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {s.property ? (
        <div className="border-t border-line p-3">
          <p className="px-2 pb-1.5 text-xs font-semibold text-muted">Your property</p>
          <Link href={`/properties/${PROPERTY_ID}`} className={cn("flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-card", focusRing)}>
            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card">
              {s.photos[0]?.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.photos[0].src} alt="" className="size-full object-cover" />
              ) : (
                <Building2 aria-hidden="true" className="size-4 text-muted" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{s.property.street}</span>
              <span className="block truncate text-xs text-muted">
                {s.property.suburb} {s.property.state}
              </span>
            </span>
          </Link>
        </div>
      ) : null}
      <div className="border-t border-line px-5 py-3 text-xs text-muted">
        Free trial · 14 days left.{" "}
        <Link href="/plans" className="font-semibold text-gold-text underline-offset-4 hover:underline">
          See plans
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-card">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 border-r border-line bg-white lg:block">{sidebar}</aside>

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] overscroll-contain bg-white shadow-xl">
            <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className={cn("absolute right-3 top-3 flex size-10 items-center justify-center rounded-lg", focusRing)}>
              <X aria-hidden="true" className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-8">
          <button type="button" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)} className={cn("-ml-1 flex size-10 items-center justify-center rounded-lg lg:hidden", focusRing)}>
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-xl sm:text-2xl">{title}</h1>
          <AlertsButton s={s} />
          <AccountMenu s={s} />
        </header>
        <main id="main" className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children(s)}
        </main>
      </div>
    </div>
  );
}

function AlertsButton({ s }: { s: AppState }) {
  const count = s.tasks.filter((t) => !t.done).length + s.issues.length;
  return (
    <Link href="/alerts" aria-label={`Alerts, ${count} open`} className={cn("relative flex size-10 items-center justify-center rounded-full text-body hover:bg-card", focusRing)}>
      <Bell aria-hidden="true" className="size-5" />
      {count ? (
        <span aria-hidden="true" className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-4 text-ink">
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
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-card", focusRing);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn("flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-card", focusRing)}
      >
        {s.profile.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.profile.photo} alt="" className="size-8 rounded-full object-cover" />
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{initials(s.profile.name, email)}</span>
        )}
        <span className="hidden max-w-[140px] truncate text-sm font-semibold sm:block">{s.profile.name || email}</span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted" />
        <span className="sr-only">Account menu</span>
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-12 z-40 w-64 rounded-[var(--radius)] border border-line bg-white p-1.5 shadow-[0_16px_40px_-20px_rgba(27,31,38,0.45)]">
          <div className="border-b border-line px-3 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold">{s.profile.name || "Your account"}</p>
            <p className="truncate text-xs text-muted" title={email}>
              {email}
            </p>
          </div>
          <div className="pt-1.5">
            <Link role="menuitem" href="/profile" className={item}>
              <User aria-hidden="true" className="size-4 text-muted" /> Your profile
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
              <RotateCcw aria-hidden="true" className={cn("size-4", confirmReset ? "text-danger" : "text-muted")} />
              {confirmReset ? <span className="font-semibold text-danger">Click again to erase all demo data</span> : "Reset demo"}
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
              <LogOut aria-hidden="true" className="size-4 text-muted" /> Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

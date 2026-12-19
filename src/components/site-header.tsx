"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { nav } from "@/content/site";
import { homeFor, useApp } from "@/lib/app-store";
import { btnInk, cn, container } from "@/lib/ui";

/** Features opens straight on its first tab. */

const navLink =
  "rounded-md px-3 py-2 text-[15px] font-medium text-ink/80 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const app = useApp();
  const home = app?.session ? homeFor(app) : null;

  // Close the mobile menu when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div className={cn(container, "flex h-16 items-center justify-between gap-6 lg:h-[72px]")}>
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(navLink, isActive(item.href) && "text-ink underline decoration-gold decoration-2 underline-offset-[10px]")}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {home ? (
            <Link href={home} className={btnInk("sm")}>
              {app?.setupDone ? "Open dashboard" : "Continue setup"}
            </Link>
          ) : (
            <>
              <Link href="/login" className={navLink}>
                Sign in
              </Link>
              <Link href="/signup" className={btnInk("sm")}>
                Start free trial
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-md text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      {open ? (
        <div id="mobile-menu" className="border-t border-line bg-white lg:hidden">
          <nav aria-label="Mobile" className={cn(container, "flex flex-col py-4")}>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="rounded-md px-2 py-3 text-lg font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-4 grid gap-3 border-t border-line pt-5">
              {home ? (
                <Link href={home} className={btnInk("md")}>
                  {app?.setupDone ? "Open dashboard" : "Continue setup"}
                </Link>
              ) : (
                <>
                  <Link href="/signup" className={btnInk("md")}>
                    Start free trial
                  </Link>
                  <Link href="/login" className="flex h-11 items-center justify-center font-semibold text-ink">
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

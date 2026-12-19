"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/app-store";
import { btnGold, cn } from "@/lib/ui";

/**
 * Phones only: a "Start free trial" bar in the thumb zone. It appears once the page's own main button
 * has scrolled away, so there is still only one gold button on screen. Hidden for signed-in users
 * and on the demo form page (which has its own main action).
 */
export function MobileCta() {
  const app = useApp();
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const nearEnd = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 220;
      setShow(window.scrollY > 560 && !nearEnd);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  if (app?.session || pathname === "/demo") return null;

  return (
    <div
      aria-hidden={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-200 motion-reduce:transition-none lg:hidden",
        show ? "translate-y-0" : "pointer-events-none translate-y-full",
      )}
    >
      <Link href="/signup" tabIndex={show ? 0 : -1} className={cn(btnGold("lg"), "w-full")}>
        Start free trial
      </Link>
      <p className="mt-1.5 text-center text-xs text-muted">Full features. No card required.</p>
    </div>
  );
}

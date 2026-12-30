"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn, focusRing } from "@/lib/ui";

/*
 * Home scrolling (owner, 20 Dec 2026, v2): one scroll gesture = one smooth jump to the next or previous
 * main section. The page never rests half way between two sections.
 *
 * - Stops: the top of the page, every `.ps-home > section`, every `[data-glide]` block, the hero film's
 *   centre (`[data-glide-center]`), the end of any section taller than the screen, and the page end.
 *   Section tops land just under the top bar, which stays visible everywhere except over the film.
 *   A thin section (the logo strip) joins the section after it, so it is never a tiny jump of its own.
 * - Wheel, trackpad, touch swipe and keys (PageUp/PageDown, Space, arrows, Home/End) each start one glide
 *   (850 ms, ease in-out). Trackpad inertia is ignored: after a jump, wheel events only count again once
 *   a new gesture starts (a 200 ms pause, a change of direction, or a clear speed-up).
 * - Tall sections (and any stretch longer than a screen between two stops) scroll freely inside; the
 *   scroll is held at their edge, and the next gesture jumps on. Nothing is ever skipped unseen.
 * - On arrival the section's content zooms in gently (scale 0.965 → 1, blur → sharp).
 * - Reduced motion: the same stops, but the jump is instant and there is no zoom.
 * CSS scroll-snap was tried first and pulled the page back to the hero; a "glide after scrolling stops"
 * version came next and could still rest between sections on phones. Both are replaced by this.
 */

type Stop = { y: number; pri: number; role: "edge" | "top" | "end" | "center"; el?: HTMLElement };
type Layout = { stops: Stop[]; zones: { a: number; b: number }[]; vh: number; max: number };

const GLIDE_MS = 850;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Ease in-out quart: a soft start and a long, calm landing.
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

let raf = 0;
let gliding = false;

/** Glide the page to `top` (shared by the section jumps and the back-to-top button). */
export function glideTo(top: number, dur = GLIDE_MS) {
  cancelAnimationFrame(raf);
  const from = window.scrollY;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const to = Math.max(0, Math.min(max, Math.round(top)));
  if (reduced() || dur <= 0 || Math.abs(to - from) < 2) {
    window.scrollTo({ top: to, behavior: "instant" });
    gliding = false;
    return;
  }
  gliding = true;
  const t0 = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / dur);
    window.scrollTo({ top: from + (to - from) * ease(t), behavior: "instant" });
    if (t < 1) raf = requestAnimationFrame(step);
    else gliding = false;
  };
  raf = requestAnimationFrame(step);
}

function measure(): Layout {
  const vh = window.innerHeight;
  const sy = window.scrollY;
  const max = Math.max(0, document.documentElement.scrollHeight - vh);
  // The bar's own row, without the open mobile menu.
  const bar = document.querySelector<HTMLElement>("header > div")?.offsetHeight ?? 0;
  const top = (el: Element) => el.getBoundingClientRect().top + sy;
  const raw: Stop[] = [
    { y: 0, pri: 4, role: "edge" },
    { y: max, pri: 0, role: "edge" },
  ];
  const joined: [number, number][] = [];

  // The film rests in the middle of the screen. Measured by layout, because the bloom transform moves it.
  document.querySelectorAll<HTMLElement>(".ps-home [data-glide-center]").forEach((el) => {
    const film = (el.firstElementChild as HTMLElement | null) ?? el;
    raw.push({ y: top(el) + film.offsetHeight / 2 - vh / 2, pri: 3, role: "center", el });
  });
  document.querySelectorAll<HTMLElement>(".ps-home > section, .ps-home [data-glide]").forEach((el) => {
    const t = top(el) - bar;
    const h = el.offsetHeight;
    if (h < vh * 0.35 && el.matches(".ps-home > section")) {
      // A thin strip: it becomes the start of the section after it.
      raw.push({ y: t, pri: 2.5, role: "top", el });
      joined.push([t + 1, t + h + 4]);
      return;
    }
    raw.push({ y: t, pri: 2, role: "top", el });
    // A section only a little taller than the space under the bar (under 12%, its bottom padding) is treated as one screen.
    if (h > (vh - bar) * 1.12 && !el.querySelector("[data-glide], [data-glide-center]")) raw.push({ y: t + bar + h - vh, pri: 1, role: "end", el });
  });

  const stops: Stop[] = [];
  raw
    .map((s) => ({ ...s, y: Math.max(0, Math.min(max, Math.round(s.y))) }))
    .filter((s) => !joined.some(([a, b]) => s.role !== "edge" && s.y > a && s.y <= b))
    .sort((a, b) => a.y - b.y)
    .forEach((s) => {
      const last = stops[stops.length - 1];
      // A section's own end is always kept, so a section a little taller than the screen scrolls only within itself.
      if (last && s.y - last.y < vh * 0.12 && !(s.role === "end" && last.el === s.el && s.y > last.y)) {
        if (s.pri > last.pri) stops[stops.length - 1] = s;
      } else stops.push(s);
    });

  // Free zones: inside a tall section, or any stretch longer than a screen (so nothing is skipped).
  const zones: Layout["zones"] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const view = b.role === "center" ? vh : vh - bar; // the bar is away when the film arrives
    if ((a.role === "top" && b.role === "end" && a.el === b.el) || b.y - a.y > view * 1.12) zones.push({ a: a.y, b: b.y });
  }
  return { stops, zones, vh, max };
}

/** The free zone the page may scroll natively in, going in direction d from y. */
const zoneFor = (m: Layout, y: number, d: number) => m.zones.find((z) => (d > 0 ? y >= z.a - 2 && y < z.b - 2 : y > z.a + 2 && y <= z.b + 2));

function nextStop(m: Layout, y: number, d: number): Stop | undefined {
  if (d > 0) return m.stops.find((s) => s.y > y + 4) ?? (y < m.max - 2 ? { y: m.max, pri: 0, role: "edge" } : undefined);
  return [...m.stops].reverse().find((s) => s.y < y - 4) ?? (y > 2 ? { y: 0, pri: 4, role: "edge" } : undefined);
}

/** The arriving section's content zooms in gently. */
function arrive(s: Stop, d: number, dur: number) {
  if (reduced() || s.role !== "top" || !s.el) return;
  const inner = s.el.classList.contains("ps-bloom") ? s.el : s.el.querySelector<HTMLElement>(".ps-bloom");
  inner?.animate(
    [
      { opacity: 0.55, transform: `translateY(${d * 24}px) scale(0.965)`, filter: "blur(4px)" },
      { opacity: 1, transform: "none", filter: "none" },
    ],
    { duration: dur + 150, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}

function jump(m: Layout, from: number, d: number) {
  const s = nextStop(m, from, d);
  if (!s) return false;
  const dur = Math.abs(s.y - window.scrollY) < m.vh * 0.5 ? 600 : GLIDE_MS;
  arrive(s, d, dur);
  glideTo(s.y, dur);
  return true;
}

/** True when the event happens inside something that scrolls on its own (a menu, a list), or in the top bar. */
function ownScroll(target: EventTarget | null, d: number) {
  let el = target instanceof Element ? target : null;
  if (el?.closest("header, [data-no-snap], [role='dialog']")) return true;
  while (el && el !== document.body && el !== document.documentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
      if (d > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function SectionSnap() {
  useEffect(() => {
    // Wheel and trackpad: one gesture, one jump. Inertia after a jump is swallowed.
    let lastWheel = 0;
    let lastDir = 0;
    let armed = true;
    const recent: number[] = [];
    // After a native scroll (inside a tall section, or a touch flick), make sure the page rests on a stop.
    let settlePending = false;
    let settleTimer = 0;
    let touching = false;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      const vh = window.innerHeight;
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * vh : e.deltaY;
      if (dy === 0 || Math.abs(e.deltaX) > Math.abs(dy)) return;
      const d = Math.sign(dy);
      if (ownScroll(e.target, d)) return;

      const now = performance.now();
      const mag = Math.abs(dy);
      const peak = Math.max(0, ...recent.slice(-3));
      if (now - lastWheel > 200 || d !== lastDir || (mag > 20 && mag > peak * 1.6)) armed = true;
      lastWheel = now;
      lastDir = d;
      recent.push(mag);
      if (recent.length > 6) recent.shift();

      // While gliding, and for the rest of a swipe that already jumped (its inertia), the page stays put.
      if (gliding || !armed) return e.preventDefault();
      const m = measure();
      const y = window.scrollY;
      const z = zoneFor(m, y, d);
      if (z) {
        // Inside a tall section: scroll normally, but hold at its edge. The rest of this swipe stops there.
        const edge = d > 0 ? z.b : z.a;
        if (d > 0 ? y + dy >= edge - 1 : y + dy <= edge + 1) {
          e.preventDefault();
          armed = false;
          glideTo(edge, 260);
        } else settlePending = true;
        return;
      }
      e.preventDefault();
      armed = false;
      jump(m, y, d);
    };

    // Touch: a swipe outside a tall section is one jump; the page follows the finger a little first.
    let t: { x0: number; y0: number; sy: number; mode: "wait" | "native" | "jump" | "skip"; lastY: number; lastT: number; v: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return void (t = null);
      touching = true;
      const p = e.touches[0];
      t = { x0: p.clientX, y0: p.clientY, sy: window.scrollY, mode: "wait", lastY: p.clientY, lastT: e.timeStamp, v: 0 };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!t) return;
      const p = e.touches[0];
      const dx = p.clientX - t.x0;
      const dy = p.clientY - t.y0;
      if (t.mode === "wait") {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        const d = dy < 0 ? 1 : -1;
        if (Math.abs(dx) > Math.abs(dy) || ownScroll(e.target, d)) t.mode = "skip";
        else if (!gliding && zoneFor(measure(), t.sy, d)) t.mode = "native";
        else t.mode = "jump";
      }
      if (t.mode === "native") {
        settlePending = true;
        return;
      }
      if (t.mode !== "jump") return;
      if (e.cancelable) e.preventDefault();
      if (!gliding) window.scrollTo({ top: t.sy - dy * 0.3, behavior: "instant" });
      const dt = Math.max(1, e.timeStamp - t.lastT);
      t.v = (p.clientY - t.lastY) / dt;
      t.lastY = p.clientY;
      t.lastT = e.timeStamp;
    };
    const onTouchEnd = () => {
      touching = false;
      const g = t;
      t = null;
      if (!g || g.mode !== "jump" || gliding) return;
      const dist = g.y0 - g.lastY; // > 0: the finger moved up, so the page goes down
      const d = dist > 0 ? 1 : -1;
      if (Math.abs(dist) > 48 || (Math.abs(dist) > 16 && Math.abs(g.v) > 0.35)) {
        if (jump(measure(), g.sy, d)) return;
      }
      glideTo(g.sy, 280);
    };

    // Keys: PageUp/PageDown, Space, arrows, Home and End.
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], header, [data-no-snap], [role='dialog']")) return;
      const keys: Record<string, [number, number]> = { PageDown: [1, 0.85], PageUp: [-1, 0.85], ArrowDown: [1, 0], ArrowUp: [-1, 0], " ": [e.shiftKey ? -1 : 1, 0.85] };
      if (e.key === " " && el?.closest("button, a, summary, [role='button']")) return;
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        return glideTo(e.key === "Home" ? 0 : measure().max, 1000);
      }
      const k = keys[e.key];
      if (!k) return;
      const [d, page] = k;
      if (gliding) return e.preventDefault();
      const m = measure();
      const y = window.scrollY;
      const z = zoneFor(m, y, d);
      if (z) {
        const edge = d > 0 ? z.b : z.a;
        const step = page ? m.vh * page : 80;
        if (d > 0 ? y + step >= edge - 1 : y - step <= edge + 1) {
          e.preventDefault();
          glideTo(edge, 450);
        } else settlePending = true;
        return;
      }
      e.preventDefault();
      jump(m, y, d);
    };

    const settle = () => {
      settlePending = false;
      if (gliding || touching) return;
      const m = measure();
      const y = window.scrollY;
      if (m.zones.some((z) => y >= z.a - 2 && y <= z.b + 2)) return;
      if (m.stops.some((s) => Math.abs(s.y - y) <= 3)) return;
      const near = m.stops.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a), m.stops[0]);
      glideTo(near.y, 600);
    };
    const onScroll = () => {
      if (!settlePending || gliding) return;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 180);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(raf);
      gliding = false;
    };
  }, []);
  return null;
}

/** A square "back to top" button in the theme. Shows once you are a screen and a half down. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 1.5);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => glideTo(0, 1000)}
      className={cn(
        "fixed bottom-24 right-4 z-30 flex size-12 items-center justify-center rounded-[var(--radius)] bg-ink text-white transition-[opacity,translate] duration-300 hover:bg-ink-soft sm:bottom-6 sm:right-6 print:hidden",
        focusRing,
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
      tabIndex={show ? 0 : -1}
    >
      <ArrowUp aria-hidden="true" className="size-5" />
    </button>
  );
}

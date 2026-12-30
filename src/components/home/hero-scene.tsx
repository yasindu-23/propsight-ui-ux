"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { BellRing, FileText } from "lucide-react";

/*
 * Home hero picture (owner, 20 Dec 2026): a flat vector house under a soft peach arch, with three small
 * made-for-web cards around it (a filed document, a reminder, an area update). No app screens.
 * Motion: the house and cards arrive once on load, the cards float very gently, and on a mouse they
 * lean a few pixels with the pointer (parallax). Everything is off under prefers-reduced-motion.
 * Styles: `.ps-scene*` and `.ps-hc*` in globals.css.
 */

const INK = "#1B1F26";
const GOLD = "#EE9F3A";
const PEACH = "#FDE7C8";

export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth) * 2 - 1;
        const y = (e.clientY / window.innerHeight) * 2 - 1;
        el.style.setProperty("--mx", x.toFixed(3));
        el.style.setProperty("--my", y.toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="ps-scene relative mx-auto aspect-[5/4] w-full max-w-[580px]">
      <svg viewBox="0 0 560 448" className="ps-scene-art absolute inset-0 h-full w-full" fill="none">
        <defs>
          <pattern id="ps-dots" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="#E3DFD8" />
          </pattern>
        </defs>

        {/* Backdrop: dot texture, a soft arch with a thin gold echo, and a gold sun. */}
        <rect x="404" y="286" width="140" height="112" fill="url(#ps-dots)" />
        <rect x="18" y="22" width="112" height="84" fill="url(#ps-dots)" />
        <path d="M112 402V236a168 168 0 0 1 336 0v166Z" fill="#FEF3E4" />
        <path className="ps-scene-echo" d="M94 402V236a186 186 0 0 1 372 0" stroke={GOLD} strokeOpacity=".45" strokeWidth="1.5" />
        <circle className="ps-scene-sun" cx="420" cy="112" r="30" fill={GOLD} />

        {/* Ground */}
        <ellipse cx="280" cy="402" rx="250" ry="16" fill={PEACH} />

        {/* Tree, in warm tints (no green). */}
        <g className="ps-scene-tree">
          <path d="M462 400v-74" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M462 360l-14-12M462 348l12-10" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <circle cx="462" cy="314" r="36" fill="#F8D7A8" />
          <circle cx="448" cy="300" r="18" fill="#FBE5C4" />
        </g>

        {/* House */}
        <g className="ps-scene-house">
          <rect x="328" y="184" width="22" height="62" fill={INK} />
          <rect x="324" y="178" width="30" height="10" rx="2" fill={INK} />
          <rect x="186" y="262" width="188" height="140" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <path d="M166 274 280 170l114 104Z" fill={INK} />
          <rect x="166" y="270" width="228" height="6" fill={GOLD} />
          <circle className="ps-scene-glow" cx="280" cy="234" r="13" fill={PEACH} />
          <rect className="ps-scene-glow" x="204" y="298" width="44" height="38" fill={PEACH} />
          <rect className="ps-scene-glow" x="312" y="298" width="44" height="38" fill={PEACH} />
          <g stroke={INK} strokeWidth="2.5">
            <rect x="204" y="298" width="44" height="38" />
            <rect x="312" y="298" width="44" height="38" />
          </g>
          <path d="M226 298v38M204 317h44M334 298v38M312 317h44" stroke={INK} strokeWidth="1.5" />
          <path d="M262 402v-58a18 18 0 0 1 36 0v58Z" fill={GOLD} />
          <circle cx="290" cy="376" r="2.6" fill={INK} />
          <rect x="252" y="400" width="56" height="5" rx="1" fill={INK} />
        </g>
        {/* A small mailbox by the door: where the papers come in. */}
        <g transform="translate(264 0)">
          <path d="M132 402v-40" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M114 364v-14a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v14Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <path d="M150 350h8v-14" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
          <rect x="118" y="330" width="18" height="12" rx="1" fill="#fff" stroke={INK} strokeWidth="1.5" transform="rotate(-12 127 336)" />
        </g>

        {/* Dashed paths from each card to the house. */}
        <g className="ps-scene-links" stroke={GOLD} strokeWidth="1.6" strokeDasharray="2 6" strokeLinecap="round">
          <path d="M150 122c20 40 30 84 40 128" />
          <path d="M408 236c-14 14-22 30-26 52" />
          <path d="M150 352c14-6 24-10 36-12" />
        </g>
      </svg>

      <Card at={{ left: "0%", top: "12%" }} i={0} depth={10}>
        <Tile>
          <FileText className="size-[1.2em]" strokeWidth={1.8} />
        </Tile>
        <span>
          <span className="block font-medium text-ink">Lease agreement</span>
          <span className="mt-[0.3em] block text-[0.86em] text-muted">Filed in Legal</span>
        </span>
      </Card>

      <Card at={{ right: "0%", top: "40%" }} i={1} depth={16}>
        <Tile>
          <BellRing className="ps-hc-bell size-[1.2em]" strokeWidth={1.8} />
        </Tile>
        <span>
          <span className="block font-medium text-ink">Smoke alarm check</span>
          <span className="mt-[0.3em] block text-[0.86em] text-gold-text">Due in 7 days</span>
        </span>
      </Card>

      <Card at={{ left: "0%", bottom: "8%" }} i={2} depth={7}>
        <span>
          <span className="block font-medium text-ink">Your suburb</span>
          <span className="mt-[0.3em] block text-[0.86em] text-muted">3 new sales nearby</span>
        </span>
        <svg viewBox="0 0 64 28" className="ps-hc-spark h-[1.9em] w-auto" fill="none">
          <path d="M2 24c8-2 10-10 18-10s10 6 18 2 12-12 24-14" stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" pathLength={1} />
          <circle cx="62" cy="2.5" r="2.6" fill={GOLD} />
        </svg>
      </Card>
    </div>
  );
}

function Card({ at, i, depth, children }: { at: CSSProperties; i: number; depth: number; children: ReactNode }) {
  return (
    <div className="ps-hc absolute" style={{ ...at, "--depth": depth } as CSSProperties}>
      <div className="ps-hc-in" style={{ "--i": i } as CSSProperties}>
        <div className="ps-hc-float flex items-center gap-[0.75em] whitespace-nowrap rounded-[var(--radius)] border border-line bg-white py-[0.7em] pl-[0.7em] pr-[1.1em] leading-tight shadow-[0_16px_40px_-20px_rgba(27,31,38,.45)]">
          {children}
        </div>
      </div>
    </div>
  );
}

function Tile({ children }: { children: ReactNode }) {
  return <span className="grid size-[2.4em] shrink-0 place-items-center rounded-[var(--radius)] bg-peach text-gold-text">{children}</span>;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { focusRing } from "@/lib/ui";

/*
 * The home hero film (v24, 23 Dec 2026): a 140 second story made with Remotion and Three.js
 * (project: propsights-hero-video, next to this app). First every property is
 * connected to Propsights, then one owner's story: documents gathered, years pass, Propsights reminds them to look after the home, the price rises, a buyer asks for
 * a missing paper, the owner logs in, finds it, shares it and sells. Brief: knowladges/20. Sized to fit the screen under the top bar.
 *
 * - Sits on the white page with no frame or border: it just plays.
 * - Voices, sound effects and music (v21). Browsers only let a film start by itself when it is muted, so there is one
 *   small button: "Play with sound" starts the story again from the beginning and plays it once with sound.
 * - Without sound it loops while it is on screen. When it leaves the screen it stops and rewinds,
 *   so coming back to it always starts from the beginning.
 * - Reduced motion: shows the poster still, with no playing.
 * - Re-render after app UI changes: see the video project's README.
 */
export function HeroFilm({ className }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(reduce.matches);
    sync();
    reduce.addEventListener("change", sync);
    const io = new IntersectionObserver(
      ([e]) => {
        if (reduce.matches) return v.pause();
        if (e.isIntersecting) {
          void v.play().catch(() => {});
        } else {
          v.pause();
          v.currentTime = 0;
        }
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => {
      io.disconnect();
      reduce.removeEventListener("change", sync);
    };
  }, []);

  /** With sound, the story starts from the beginning; without, it just goes quiet and plays on. */
  const hear = (on: boolean) => {
    const v = ref.current;
    if (!v) return;
    v.muted = !on;
    if (on) v.currentTime = 0;
    setSound(on);
    void v.play().catch(() => {});
  };

  return (
    <div className="relative h-full">
      <video
        ref={ref}
        className={className}
        src="/hero/propsights-hero.mp4?v=24"
        poster="/hero/propsights-hero-poster.jpg?v=24"
        muted
        loop={!sound}
        onEnded={() => hear(false)}
        playsInline
        preload="auto"
        autoPlay={!still}
        aria-label="How Propsights works: every property and its documents in one place. Years later the owner sells, a buyer asks for a missing building permit, and the owner finds it in Propsights and shares it."
        width={1920}
        height={1080}
      />
      <button
        type="button"
        onClick={() => hear(!sound)}
        className={`absolute bottom-3 right-3 inline-flex h-11 items-center gap-2 rounded-[var(--radius)] border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:border-rule lg:bottom-8 lg:right-8 ${focusRing}`}
      >
        {sound ? <VolumeX aria-hidden className="size-[18px]" /> : <Volume2 aria-hidden className="size-[18px] text-gold-text" />}
        {sound ? "Mute" : "Play with sound"}
      </button>
    </div>
  );
}

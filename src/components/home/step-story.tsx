"use client";

import { useEffect, useRef, useState } from "react";
import { steps } from "@/content/site";
import { artFrame, cn } from "@/lib/ui";
import { Illustration, type IllustrationName } from "@/components/illustration";

/*
 * "Ready in four steps" (after spaceship.com's Choose / Connect / Configure / Create):
 * the step list stays put on the left while you scroll, the active step lights up and the picture changes.
 * On phones each step is a card (the home card style) with its picture. Pictures use the shared artFrame size.
 */
export function StepStory() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="mt-14 lg:grid lg:grid-cols-2 lg:gap-14">
      {/* Desktop: sticky list + picture. */}
      <div className="hidden lg:block">
        <div className="sticky top-28 flex gap-10">
          <ol className="flex flex-col gap-1 border-l-2 border-line">
            {steps.map((s, i) => (
              <li key={s.title} className={cn("-ml-[2px] border-l-2 py-3 pl-6 transition-colors duration-300", i === active ? "border-gold" : "border-transparent")}>
                <p className={cn("font-display text-2xl font-medium leading-snug transition-colors duration-300", i === active ? "text-ink" : "text-muted/60")}>{s.title}</p>
                <p className={cn("grid transition-[grid-template-rows,opacity] duration-300", i === active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                  <span className="overflow-hidden pt-1 text-body">{s.short}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="space-y-6 lg:space-y-0">
        {steps.map((s, i) => (
          <div
            key={s.title}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-i={i}
            className="lg:flex lg:min-h-[70vh] lg:items-center"
          >
            <div className="w-full max-lg:rounded-[var(--radius)] max-lg:border max-lg:border-line max-lg:bg-white max-lg:p-6 sm:max-lg:p-8">
              <div className={artFrame}>
                <Illustration name={s.art as IllustrationName} sizes="(min-width: 1024px) 480px, 90vw" className="max-h-full w-auto" />
              </div>
              {/* Phones: the words sit under each picture. */}
              <div className="mt-6 lg:hidden">
                <p className="text-sm font-medium text-gold-text">Step {i + 1}</p>
                <h3 className="mt-2 text-2xl font-medium leading-snug text-ink">{s.title}</h3>
                <p className="mt-3 text-body">{s.short}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lightbulb } from "lucide-react";
import { guideFor, guideLink, guideMatches, guides, guideTopics, type Guide } from "@/content/guides";
import { MAIN_PROPERTY, type AppState } from "@/lib/app-store";
import { btnGold, btnOutline, cn, focusRing } from "@/lib/ui";
import { IconTile, Modal, SearchBox } from "./kit";

/**
 * "Guide me" (owner, 30 Dec 2026): a popup that opens on the guide for the page you're on, with every other guide
 * in a searchable list beside it. On phones the list and the guide take turns.
 */
export function GuidePopup({ s, pathname, onClose }: { s: AppState; pathname: string; onClose: () => void }) {
  const here = guideFor(pathname);
  const [id, setId] = useState(here?.id ?? guides[0].id);
  /** Phones: the list, or one guide. */
  const [listing, setListing] = useState(!here);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = guides.filter((g) => !q || guideMatches(g, q));
  const guide = guides.find((g) => g.id === id)!;
  const detail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // A new guide starts at its top; the open one is in view in the list.
  useEffect(() => {
    detail.current?.scrollTo({ top: 0 });
  }, [id]);
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && row) box.scrollTop = row.offsetTop - 90;
  }, []);

  return (
    <Modal bare size="lg" icon={Lightbulb} title="Guides" onClose={onClose}>
      <div className="grid h-[min(640px,88dvh)] min-h-0 grid-cols-1 sm:grid-cols-[272px_minmax(0,1fr)]">
        <div className={cn("min-h-0 flex-col border-line bg-card sm:flex sm:border-r", listing ? "flex" : "hidden")}>
          <div className="shrink-0 px-4 pb-3 pt-5">
            <p aria-hidden="true" className="px-1 font-display text-xl">
              Guides
            </p>
            <div className="mt-3">
              <SearchBox label="Search guides" placeholder="Search guides" value={query} onChange={setQuery} className="w-full" />
            </div>
          </div>
          <div ref={list} className="relative min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 pb-5">
            {guideTopics.map((t) => {
              const rows = found.filter((g) => g.topic === t.id);
              return rows.length ? (
                <section key={t.id} aria-label={t.label}>
                  <h3 className="px-2 pb-1 font-sans text-xs font-medium text-muted">{t.label}</h3>
                  <ul className="space-y-0.5">
                    {rows.map((g) => (
                      <li key={g.id}>
                        <button
                          type="button"
                          aria-current={g.id === id ? "true" : undefined}
                          onClick={() => {
                            setId(g.id);
                            setListing(false);
                          }}
                          className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm transition-colors sm:min-h-9", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0", g.id === id ? "sm:bg-peach/80 sm:font-medium sm:[&>svg]:text-gold-text" : "text-body hover:bg-paper")}
                        >
                          <g.icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
                          <span className="min-w-0 flex-1 truncate">{g.title}</span>
                          {g.id === here?.id ? <span className="shrink-0 text-[11px] text-gold-text">This page</span> : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null;
            })}
            {found.length ? null : <p className="px-2 py-6 text-center text-sm text-muted">No guides match.</p>}
          </div>
        </div>

        <GuideDetail key={guide.id} ref={detail} guide={guide} here={guide.id === here?.id} href={guideLink(guide.href, s.activePropertyId || MAIN_PROPERTY)} className={listing ? "hidden sm:flex" : "flex"} onBack={() => setListing(true)} onClose={onClose} />
      </div>
    </Modal>
  );
}

function GuideDetail({ ref, guide: g, here, href, className, onBack, onClose }: { ref: React.Ref<HTMLDivElement>; guide: Guide; here: boolean; href: string; className: string; onBack: () => void; onClose: () => void }) {
  return (
    <article aria-label={g.title} className={cn("min-h-0 min-w-0 flex-col", className)}>
      <div ref={ref} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-5 sm:px-9 sm:pt-9">
        <button type="button" onClick={onBack} className={cn("mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg text-sm text-muted sm:hidden", focusRing)}>
          <ArrowLeft aria-hidden="true" className="size-4" /> All guides
        </button>
        <IconTile icon={g.icon} size="lg" />
        <h3 className="mt-4 text-[1.625rem] font-medium leading-tight sm:text-3xl">{g.title}</h3>
        <p className="mt-2 max-w-md text-[15px] text-body">{g.summary}</p>

        {g.can ? (
          <ul className="mt-6 space-y-2.5">
            {g.can.map((x) => (
              <li key={x} className="flex gap-2.5 text-sm">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold-text" /> {x}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-7 rounded-2xl bg-card p-5">
          <h4 className="font-display text-lg">How to do it</h4>
          <ol className="mt-4">
            {g.steps.map((x, i) => (
              <li key={x} className="relative flex gap-3.5 pb-4 last:pb-0">
                {i < g.steps.length - 1 ? <span aria-hidden="true" className="absolute bottom-0 left-[13px] top-7 w-px bg-stone" /> : null}
                <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gold text-[13px] font-semibold text-ink">
                  {i + 1}
                </span>
                <span className="pt-1 text-sm leading-relaxed">{x}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-5 py-3.5 sm:px-9">
        {here ? (
          <button type="button" className={btnGold("md")} onClick={onClose}>
            <Check aria-hidden="true" className="size-4" /> Got it
          </button>
        ) : (
          <>
            <button type="button" className={btnOutline("md")} onClick={onClose}>
              Close
            </button>
            <Link href={href} onClick={onClose} className={btnGold("md")}>
              {g.cta} <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
            </Link>
          </>
        )}
      </div>
    </article>
  );
}

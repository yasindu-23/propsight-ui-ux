"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ExtraProperty, AppState } from "@/lib/app-store";
import { PROPERTY_NAV, sectionHref, type PropertyTab } from "@/lib/nav";
import { cn, focusRing } from "@/lib/ui";
import { Area } from "./property/area";
import { Compliance } from "./property/compliance";
import { Documents } from "./property/documents";
import { Financials } from "./property/financials";
import { Gallery } from "./property/gallery";
import { Insights } from "./property/insights";
import { Maintenance } from "./property/maintenance";
import { Overview } from "./property/overview";
import { Team } from "./property/team";
import { Tenants } from "./property/tenants";
import type { SectionProps } from "./property/shared";

/*
 * Property pages (owner, 30 Dec 2026): the same sections, order, names and layout as staging, one file each in
 * ./property. Every section shows one property (`pid`) and only its records, and edits them in place.
 * Sections the user left empty are filled from src/content/dummy-data.ts.
 */
const SECTIONS: Record<PropertyTab, (p: SectionProps) => React.ReactNode> = {
  overview: Overview,
  financials: Financials,
  tenants: Tenants,
  maintenance: Maintenance,
  compliance: Compliance,
  documents: Documents,
  gallery: Gallery,
  team: Team,
  insights: Insights,
  area: Area,
};

export function PropertyTabs({ s, p, tab }: { s: AppState; p: ExtraProperty; tab: PropertyTab }) {
  const Section = SECTIONS[tab];
  // Phones: bring the open section's tab into view.
  const current = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = current.current;
    if (el?.parentElement?.parentElement) el.parentElement.parentElement.scrollLeft = el.offsetLeft - 16;
  }, []);

  return (
    <div>
      {/* Phones and tablets only: on desktop the sidebar lists these sections already. */}
      <div className="relative -mx-4 mb-5 overflow-x-auto border-b border-line px-4 sm:-mx-6 sm:px-6 lg:hidden">
        <nav aria-label="Property sections" className="flex min-w-max gap-1">
          {PROPERTY_NAV.map((t) => (
            <Link
              key={t.tab}
              ref={tab === t.tab ? current : undefined}
              href={sectionHref(p.id, t.tab)}
              aria-current={tab === t.tab ? "page" : undefined}
              className={cn("-mb-px flex h-11 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm", focusRing, tab === t.tab ? "border-gold font-medium text-gold-text" : "border-transparent text-muted")}
            >
              <t.icon aria-hidden="true" className="size-4" /> {t.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Keyed by property, so open forms reset when the owner switches property. */}
      <div key={p.id + tab} className="ps-step-in">
        <Section s={s} p={p} pid={p.id} />
      </div>
    </div>
  );
}

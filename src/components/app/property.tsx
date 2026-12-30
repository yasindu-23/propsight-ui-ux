"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, ChevronRight, LayoutGrid, List, MapPin, Plus, PlusCircle, Search } from "lucide-react";
import { MAIN_PROPERTY, allProperties, formatMoney, getProperty, getState, ofProperty, saveProperty, uid, update, type AppState, type ExtraProperty } from "@/lib/app-store";
import { propertyStatus, valueOf, weeklyRent, yieldOf } from "@/lib/figures";
import { PROPERTY_NAV, sectionHref, tabFromSlug } from "@/lib/nav";
import { btnGold, btnOutline, cn, focusRing, input, panel } from "@/lib/ui";
import { AppShell } from "./app-shell";
import { Dropdown } from "./controls";
import { Badge, Empty, ViewToggle, card } from "./kit";
import { PageSkeleton } from "./skeletons";
import { PropertyForm } from "./pages/property-form";
import { PropertyTabs } from "./pages/property-tabs";
import { tidy } from "./steps/report-personal";

/** /properties/[id] (Overview) and /properties/[id]/[section]: one section per page, like staging. */
export function PropertyPage() {
  const params = useParams<{ id: string; section?: string }>();
  const id = params?.id ?? MAIN_PROPERTY;
  const tab = tabFromSlug(params?.section);

  // Opening a property makes it the one the sidebar shows sections for.
  useEffect(() => {
    if (getProperty(getState(), id) && getState().activePropertyId !== id) update({ activePropertyId: id });
  }, [id]);

  return (
    <AppShell title={PROPERTY_NAV.find((n) => n.tab === tab)!.label} skeleton={<PageSkeleton />}>
      {(s) => {
        const p = getProperty(s, id);
        return p ? <PropertyTabs s={s} p={p} tab={tab} /> : <NoProperty known={!!s.property} />;
      }}
    </AppShell>
  );
}

/** /properties/new */
export function AddPropertyPage() {
  const router = useRouter();
  return (
    <AppShell title="Add a property" skeleton={<PageSkeleton />}>
      {(s) => (
        <section aria-label="Add a property" className={cn(card, "mx-auto max-w-2xl sm:p-6")}>
          <h2 className="font-display text-2xl tracking-tight">Add a property</h2>
          <p className="mt-1 text-sm text-muted">Just the basics. You can add everything else once it&apos;s saved.</p>
          <div className="mt-5">
            <PropertyForm
              submitLabel="Save property"
              onCancel={() => router.back()}
              onSave={(np) => {
                const id = s.property ? uid() : MAIN_PROPERTY;
                saveProperty(id, np);
                update({ activePropertyId: id });
                router.push(sectionHref(id, "overview"));
              }}
            />
          </div>
        </section>
      )}
    </AppShell>
  );
}

/** /properties: staging's list, with search, filters, cards or rows, and Add property as the last card. */
export function PropertiesPage() {
  return (
    <AppShell title="Properties" skeleton={<PageSkeleton />}>
      {(s) => (allProperties(s).length ? <PropertyList s={s} /> : <NoProperty known={false} />)}
    </AppShell>
  );
}

const ANY_STATUS = "All statuses";
const ANY_TYPE = "All types";

function PropertyList({ s }: { s: AppState }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(ANY_STATUS);
  const [type, setType] = useState(ANY_TYPE);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const all = allProperties(s);
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (p) => (!q || `${p.street} ${p.suburb} ${p.postcode}`.toLowerCase().includes(q)) && (status === ANY_STATUS || propertyStatus(s, p.id) === status) && (type === ANY_TYPE || p.type === type),
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className={cn(panel, "flex flex-wrap items-center gap-2 p-3")}>
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Search properties</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
          <input type="search" className={cn(input, "pl-9")} placeholder="Search by street or suburb" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="w-36">
          <Dropdown label="Status" hideLabel compact value={status} options={[ANY_STATUS, "Leased", "Vacant"]} onChange={(v) => setStatus(v || ANY_STATUS)} />
        </div>
        <div className="w-36">
          <Dropdown label="Type" hideLabel compact value={type} options={[ANY_TYPE, ...new Set(all.map((p) => p.type))]} onChange={(v) => setType(v || ANY_TYPE)} />
        </div>
        <span aria-live="polite" className="px-1 text-xs text-muted">
          {shown.length} of {all.length}
        </span>
        <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
      </div>

      {!shown.length ? (
        <Empty icon={Building2} title="No properties match" text="Try another search, or clear the filters.">
          <button
            type="button"
            className={btnOutline("sm")}
            onClick={() => {
              setQuery("");
              setStatus(ANY_STATUS);
              setType(ANY_TYPE);
            }}
          >
            Clear filters
          </button>
        </Empty>
      ) : (
        <ul className={cn("grid grid-cols-1 gap-3 sm:gap-4", layout === "grid" && "md:grid-cols-2")}>
          {shown.map((p) => (
            <li key={p.id}>
              <PropertyCard s={s} p={p} row={layout === "list"} />
            </li>
          ))}
          <li>
            <Link
              href="/properties/new"
              className={cn("flex h-full items-center justify-center gap-2 rounded-2xl border border-dashed border-rule p-5 text-sm font-medium text-gold-text transition-colors hover:border-gold hover:bg-white", layout === "grid" && "min-h-40 flex-col", focusRing)}
            >
              <PlusCircle aria-hidden="true" className="size-5" /> Add property
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}

function PropertyCard({ s, p, row }: { s: AppState; p: ExtraProperty; row: boolean }) {
  const rent = weeklyRent(s, p.id);
  const y = yieldOf(s, p);
  const status = propertyStatus(s, p.id);
  const photo = ofProperty(s.photos, p.id).find((x) => x.src && !x.sample)?.src;
  const facts = [
    ["Value", formatMoney(valueOf(p), p.country)],
    ["Rent", rent ? `${formatMoney(rent, p.country)} / wk` : "–"],
    ["Yield", y ? `${y.toFixed(1)}%` : "–"],
  ];
  return (
    <Link href={sectionHref(p.id, "overview")} className={cn(card, "group block h-full transition hover:border-gold/50 hover:shadow-md", row && "sm:flex sm:items-center sm:justify-between sm:gap-6", focusRing)}>
      <span className="flex items-start gap-3">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-xl leading-tight group-hover:text-gold-text">{tidy(p.street)}</span>
          <span className="mt-1 flex items-center gap-1 text-xs text-muted">
            <MapPin aria-hidden="true" className="size-3 shrink-0" /> {tidy(p.suburb)} {p.state} {p.postcode}
          </span>
        </span>
        <Badge tone={status === "Leased" ? "good" : "gold"}>{status}</Badge>
      </span>
      <span className={cn("grid grid-cols-3 gap-3 text-xs", row ? "mt-4 sm:mt-0 sm:min-w-72" : "mt-4")}>
        {facts.map(([k, v]) => (
          <span key={k}>
            <span className="block text-muted">{k}</span>
            <span className="mt-1 block font-medium tabular-nums">{v}</span>
          </span>
        ))}
      </span>
      {!row ? (
        <span className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          {p.type}
          <span className="inline-flex items-center gap-1 font-medium text-gold-text">
            Open property <ChevronRight aria-hidden="true" className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function NoProperty({ known }: { known: boolean }) {
  return (
    <Empty icon={Building2} title={known ? "We couldn't find that property" : "No property yet"} text={known ? "It may have been removed." : "Add your first property to start keeping its records."}>
      <Link href={known ? "/properties" : "/properties/new"} className={known ? btnOutline("sm") : btnGold("sm")}>
        {known ? null : <Plus aria-hidden="true" className="size-3.5" />}
        {known ? "See all properties" : "Add your property"}
      </Link>
    </Empty>
  );
}

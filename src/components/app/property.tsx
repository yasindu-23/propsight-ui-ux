"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArchiveRestore, Bath, BedDouble, Building2, Car, ChevronRight, DoorOpen, Home, KeyRound, LayoutGrid, List, MapPin, Percent, Plus, PlusCircle, RotateCcw, Tag } from "lucide-react";
import { MAIN_PROPERTY, allProperties, archivedProperties, formatMoney, getProperty, getState, ofProperty, saveProperty, setArchived, uid, update, type AppState, type ExtraProperty } from "@/lib/app-store";
import { propertyStatus, valueOf, weeklyRent, yieldOf } from "@/lib/figures";
import { iconOf } from "@/lib/icons";
import { PROPERTY_NAV, sectionHref, tabFromSlug } from "@/lib/nav";
import { btnGold, btnOutline, cn, focusRing } from "@/lib/ui";
import { AppShell } from "./app-shell";
import { Badge, Empty, FilterBar, FilterSelect, IconTile, SearchBox, SortSelect, Tabs, ViewToggle, card } from "./kit";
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
    if (allProperties(getState()).some((p) => p.id === id) && getState().activePropertyId !== id) update({ activePropertyId: id });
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
          <div className="flex items-center gap-3.5">
            <IconTile icon={Home} size="lg" />
            <div>
              <h2 className="text-2xl font-medium leading-tight">Add a property</h2>
              <p className="mt-0.5 text-sm text-muted">Just the basics. You can add everything else once it&apos;s saved.</p>
            </div>
          </div>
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

const ANY_TYPE = "All types";
const SORTS = ["Order added", "Highest value", "Highest rent", "Street A to Z"] as const;
type Status = "all" | "Leased" | "Vacant";

function PropertyList({ s }: { s: AppState }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [type, setType] = useState(ANY_TYPE);
  const [sort, setSort] = useState<string>(SORTS[0]);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const all = allProperties(s);
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (p) => (!q || `${p.street} ${p.suburb} ${p.postcode}`.toLowerCase().includes(q)) && (status === "all" || propertyStatus(s, p.id) === status) && (type === ANY_TYPE || p.type === type),
  );
  if (sort === "Highest value") shown.sort((a, b) => valueOf(b) - valueOf(a));
  if (sort === "Highest rent") shown.sort((a, b) => weeklyRent(s, b.id) - weeklyRent(s, a.id));
  if (sort === "Street A to Z") shown.sort((a, b) => a.street.localeCompare(b.street, undefined, { numeric: true }));
  const count = (st: Status) => all.filter((p) => st === "all" || propertyStatus(s, p.id) === st).length;
  const filtered = !!q || status !== "all" || type !== ANY_TYPE;
  const clear = () => {
    setQuery("");
    setStatus("all");
    setType(ANY_TYPE);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <Tabs
        label="Status"
        value={status}
        onChange={setStatus}
        options={[
          { id: "all", label: "All", icon: LayoutGrid, count: count("all") },
          { id: "Leased", label: "Leased", icon: KeyRound, count: count("Leased") },
          { id: "Vacant", label: "Vacant", icon: DoorOpen, count: count("Vacant") },
        ]}
      />
      <FilterBar label="Filter properties" shown={shown.length} total={all.length} onClear={filtered ? clear : undefined}>
        <SearchBox label="Search properties" placeholder="Search by street or suburb" value={query} onChange={setQuery} />
        <FilterSelect label="Type" icon={Building2} value={type} any={ANY_TYPE} options={[...new Set(all.map((p) => p.type))]} onChange={setType} />
        <SortSelect value={sort} options={SORTS} onChange={setSort} />
        <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
      </FilterBar>

      {!shown.length ? (
        <Empty icon={Building2} title="No properties match" text="Try another search, or clear the filters.">
          <button type="button" className={btnOutline("sm")} onClick={clear}>
            <RotateCcw aria-hidden="true" className="size-3.5" /> Clear filters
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
              <IconTile icon={PlusCircle} size="md" /> Add property
            </Link>
          </li>
        </ul>
      )}

      {archivedProperties(s).length ? (
        <section aria-label="Archived properties" className={card}>
          <h3 className="text-lg font-medium">Archived</h3>
          <p className="mt-0.5 text-sm text-muted">Kept with all their records, but not counted in your totals.</p>
          <ul className="mt-3 divide-y divide-line">
            {archivedProperties(s).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <IconTile icon={iconOf(p.type, Building2)} />
                <Link href={sectionHref(p.id, "overview")} className={cn("min-w-0 flex-1 truncate rounded-sm text-sm font-medium hover:underline", focusRing)}>
                  {tidy(p.street)}, {tidy(p.suburb)} {p.state}
                </Link>
                <button type="button" className={btnOutline("sm")} onClick={() => setArchived(p.id, false)}>
                  <ArchiveRestore aria-hidden="true" className="size-3.5" /> Restore<span className="sr-only"> {tidy(p.street)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function PropertyCard({ s, p, row }: { s: AppState; p: ExtraProperty; row: boolean }) {
  const rent = weeklyRent(s, p.id);
  const y = yieldOf(s, p);
  const status = propertyStatus(s, p.id);
  const photo = ofProperty(s.photos, p.id).find((x) => x.src && !x.sample)?.src;
  const facts = [
    { k: "Value", v: formatMoney(valueOf(p), p.country), icon: Tag },
    { k: "Rent", v: rent ? `${formatMoney(rent, p.country)} / wk` : "–", icon: KeyRound },
    { k: "Yield", v: y ? `${y.toFixed(1)}%` : "–", icon: Percent },
  ];
  const rooms = [
    { n: p.beds, word: "bedrooms", icon: BedDouble },
    { n: p.baths, word: "bathrooms", icon: Bath },
    { n: p.cars, word: "car spaces", icon: Car },
  ];
  return (
    <Link href={sectionHref(p.id, "overview")} className={cn(card, "group block h-full transition-colors hover:border-gold", row && "sm:flex sm:items-center sm:justify-between sm:gap-6", focusRing)}>
      <span className="flex items-start gap-3">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
        ) : (
          <IconTile icon={iconOf(p.type, Building2)} size="lg" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-xl leading-tight group-hover:text-gold-text">{tidy(p.street)}</span>
          <span className="mt-1 flex items-center gap-1 text-xs text-muted">
            <MapPin aria-hidden="true" className="size-3 shrink-0" /> {tidy(p.suburb)} {p.state} {p.postcode}
          </span>
        </span>
        <Badge tone={status === "Leased" ? "good" : "gold"}>{status}</Badge>
      </span>
      <span className={cn("grid grid-cols-3 gap-3 text-xs", row ? "mt-4 sm:mt-0 sm:min-w-72" : "mt-4")}>
        {facts.map(({ k, v, icon: Icon }) => (
          <span key={k}>
            <span className="flex items-center gap-1 text-muted">
              <Icon aria-hidden="true" className="size-3.5" /> {k}
            </span>
            <span className="mt-1 block text-sm font-medium tabular-nums">{v}</span>
          </span>
        ))}
      </span>
      {!row ? (
        <span className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          <span className="flex items-center gap-3">
            {rooms.map(({ n, word, icon: Icon }) => (
              <span key={word} className="inline-flex items-center gap-1 tabular-nums">
                <Icon aria-hidden="true" className="size-4" /> {n}
                <span className="sr-only"> {word}</span>
              </span>
            ))}
          </span>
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
    <Empty icon={Building2} art="step-add-property" title={known ? "We couldn't find that property" : "No property yet"} text={known ? "It may have been removed." : "Add your first property to start keeping its records."}>
      <Link href={known ? "/properties" : "/properties/new"} className={known ? btnOutline("sm") : btnGold("sm")}>
        {known ? <Building2 aria-hidden="true" className="size-3.5" /> : <Plus aria-hidden="true" className="size-3.5" />}
        {known ? "See all properties" : "Add your property"}
      </Link>
    </Empty>
  );
}

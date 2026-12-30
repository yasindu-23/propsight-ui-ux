"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, ChevronLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { tabFromSlug } from "@/lib/unlocks";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { intentions } from "@/content/onboarding";
import { MAIN_PROPERTY, allProperties, formatMoney, getProperty, getState, ofProperty, removeProperty, saveProperty, uid, update, type AppState } from "@/lib/app-store";
import { btnGold, btnInk, btnOutline, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "./app-shell";
import { PageSkeleton } from "./skeletons";
import { PropertyForm } from "./pages/property-form";
import { PropertyTabs, TABS } from "./pages/property-tabs";
import { tidy } from "./steps/report-personal";

/** /properties/[id]: one property (the first is "main"; added ones have their own id). */
/** /properties/[id] (Overview) and /properties/[id]/[section] (one section per page, like staging). */
export function PropertyPage() {
  const params = useParams<{ id: string; section?: string }>();
  const id = params?.id ?? MAIN_PROPERTY;
  const tab = tabFromSlug(params?.section);
  const label = TABS.find((t) => t.id === tab)?.label;
  return (
    <AppShell title={tab === "overview" || !label ? "Property" : label} skeleton={<PageSkeleton />}>
      {(s) => {
        const p = getProperty(s, id);
        if (!p) return <NoProperty known={!!s.property} />;
        return tab === "overview" ? <PropertyBody key={id} s={s} id={id} /> : <SectionPage key={id} s={s} id={id} tab={tab} label={label ?? ""} />;
      }}
    </AppShell>
  );
}

/** A section on its own page: a slim header (section · property, back to the property) and the section itself. */
function SectionPage({ s, id, tab, label }: { s: AppState; id: string; tab: string; label: string }) {
  const p = getProperty(s, id)!;
  useEffect(() => {
    if (getState().activePropertyId !== id) update({ activePropertyId: id });
  }, [id]);
  return (
    <div className="space-y-5">
      {/* The header already names the section, so only the way back to the property sits here. */}
      <Link href={`/properties/${id}`} className="inline-flex items-center gap-1 text-sm text-body underline-offset-4 hover:text-ink hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> {tidy(p.street)}
        <span className="sr-only">: back to the property ({label})</span>
      </Link>
      <PropertyTabs s={s} pid={id} tab={tab} />
    </div>
  );
}

/** /properties/new */
export function AddPropertyPage() {
  const router = useRouter();
  return (
    <AppShell title="Add a property" skeleton={<PageSkeleton />}>
      {(s) => (
        <section className={cn(panel, "mx-auto max-w-2xl p-6 sm:p-8")}>
          <h2 className="text-2xl">Add a property</h2>
          <p className="mt-1 text-[15px] text-body">Just the basics. You can add documents, repairs and checks once it&apos;s saved.</p>
          <div className="mt-6">
            <PropertyForm
              submitLabel="Save property"
              onCancel={() => router.back()}
              onSave={(np) => {
                const id = s.property ? uid() : MAIN_PROPERTY;
                saveProperty(id, np);
                update({ activePropertyId: id });
                router.push(`/properties/${id}`);
              }}
            />
          </div>
        </section>
      )}
    </AppShell>
  );
}

/** /properties: every property as a card, with Add property. */
export function PropertiesPage() {
  return (
    <AppShell title="All properties" skeleton={<PageSkeleton />}>
      {(s) => {
        const list = allProperties(s);
        if (!list.length) return <NoProperty known={false} />;
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] text-body">
                {list.length} {list.length === 1 ? "property" : "properties"} · {formatMoney(list.reduce((n, x) => n + (x.value ?? 0), 0), list[0].country)} in total
              </p>
              <Link href="/properties/new" className={btnGold("md")}>
                <Plus aria-hidden="true" className="size-4" /> Add property
              </Link>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p) => {
                const photo = ofProperty(s.photos, p.id).find((x) => x.src);
                const open = ofProperty(s.tasks, p.id).filter((x) => !x.done).length + ofProperty(s.issues, p.id).length;
                return (
                  <li key={p.id} className={cn(panel, "overflow-hidden")}>
                    <Link href={`/properties/${p.id}`} className={cn("block", focusRing)}>
                      <div className="flex aspect-[16/10] items-center justify-center bg-card">
                        {photo?.src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photo.src} alt={`Photo of ${p.street}`} className="size-full object-cover" />
                        ) : (
                          <Building2 aria-hidden="true" className="size-10 text-rule" />
                        )}
                      </div>
                      <div className="p-5">
                        <h2 className="truncate font-sans text-lg font-semibold tracking-normal">{tidy(p.street)}</h2>
                        <p className="text-[15px] text-body">
                          {tidy(p.suburb)} {p.state} {p.postcode}
                        </p>
                        <p className="mt-2 text-[15px] text-ink">
                          {p.type} · {formatMoney(p.value, p.country)}
                        </p>
                        <p className="mt-1 text-sm text-body">{open ? `${open} open ${open === 1 ? "item" : "items"}` : "Nothing open"}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }}
    </AppShell>
  );
}

function NoProperty({ known }: { known: boolean }) {
  return (
    <div className={cn(panel, "p-10 text-center")}>
      <Building2 aria-hidden="true" className="mx-auto size-10 text-rule" />
      <h2 className="mt-3 text-2xl">{known ? "We couldn't find that property" : "No property yet"}</h2>
      <p className="mt-1 text-[15px] text-body">{known ? "It may have been removed." : "Add your first property to start keeping its records."}</p>
      <Link href={known ? "/properties" : "/properties/new"} className={cn(btnOutline("md"), "mt-5")}>
        {known ? "See all properties" : "Add your property"}
      </Link>
    </div>
  );
}

function PropertyBody({ s, id }: { s: AppState; id: string }) {
  const p = getProperty(s, id)!;
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const intention = intentions.find((i) => i.id === s.intention)?.title ?? "Not set";
  const photo = ofProperty(s.photos, id).find((x) => x.src);

  // Opening a property makes it the one the sidebar shows sections for.
  useEffect(() => {
    if (getState().activePropertyId !== id) update({ activePropertyId: id });
  }, [id]);

  return (
    <div className="space-y-6">
      <section className={cn(panel, "overflow-hidden")}>
        {editing ? (
          <div className="p-6 sm:p-8">
            <h2 className="text-2xl">Edit property details</h2>
            <div className="mt-5">
              <PropertyForm
                initial={p}
                submitLabel="Save changes"
                onCancel={() => setEditing(false)}
                onSave={(np) => {
                  saveProperty(id, np);
                  setEditing(false);
                }}
              />
            </div>
            {id !== MAIN_PROPERTY ? (
              <div className="mt-6 border-t border-line pt-5">
                {confirmRemove ? (
                  <div role="alertdialog" aria-label="Remove this property?" className="flex flex-wrap items-center gap-2 rounded-[var(--radius)] bg-danger-soft px-3 py-2">
                    <span className="mr-1 text-[15px] font-semibold text-ink">Remove this property and its records?</span>
                    <button
                      type="button"
                      className={btnInk("sm")}
                      onClick={() => {
                        removeProperty(id);
                        router.push("/properties");
                      }}
                    >
                      Yes, remove
                    </button>
                    <button type="button" className={btnOutline("sm")} onClick={() => setConfirmRemove(false)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button type="button" className="flex items-center gap-1.5 text-sm font-semibold text-danger hover:underline" onClick={() => setConfirmRemove(true)}>
                    <Trash2 aria-hidden="true" className="size-4" /> Remove this property
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid md:grid-cols-[minmax(0,1fr)_300px]">
            <div className="p-6 sm:p-8">
              <p className="text-sm font-semibold text-gold-text">{p.type}</p>
              <h2 className="mt-1 text-[clamp(1.6rem,3.5vw,2.3rem)] leading-tight">{tidy(p.street)}</h2>
              <p className="text-[17px] text-body">
                {tidy(p.suburb)} {p.state} {p.postcode}
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                {[
                  ["Your estimate", formatMoney(p.value, p.country)],
                  ["Bedrooms", p.beds],
                  ["Bathrooms", p.baths],
                  ["Car spaces", p.cars],
                  ["Your intention", intention],
                  ["Area updates", s.intelligence.on ? s.intelligence.frequency : "Off"],
                ].map(([k, v]) => (
                  <div key={String(k)}>
                    <dt className="text-sm text-body">{k}</dt>
                    <dd className="text-[17px] font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className={cn(btnOutline("sm"), "mt-6")} onClick={() => setEditing(true)}>
                <Pencil aria-hidden="true" className="size-4" /> Edit details
              </button>
            </div>
            <div className="relative hidden min-h-56 items-center justify-center bg-card md:flex">
              {photo?.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.src} alt={`Photo of ${p.street}`} className="absolute inset-0 size-full object-cover" />
              ) : (
                <Illustration name={"hero-property" as IllustrationName} className="max-w-[240px] p-6" sizes="240px" />
              )}
            </div>
          </div>
        )}
      </section>

      <PropertyTabs s={s} pid={id} tab="overview" />
    </div>
  );
}

export function ComingSoon({ title, text, art = "feature-dashboard" }: { title: string; text: string; art?: IllustrationName }) {
  return (
    <AppShell title={title} skeleton={<PageSkeleton />}>
      {() => (
        <div className={cn(panel, "mx-auto grid max-w-3xl items-center gap-8 p-8 sm:p-10 md:grid-cols-[1fr_220px]")}>
          <div>
            <h2 className="text-2xl">{title} is coming to this demo</h2>
            <p className="mt-2 text-[15px] text-body">{text}</p>
            <Link href="/dashboard" className={cn(btnOutline("md"), "mt-5")}>
              Back to dashboard
            </Link>
          </div>
          <Illustration name={art} className="max-w-[220px]" sizes="220px" />
        </div>
      )}
    </AppShell>
  );
}

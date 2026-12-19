"use client";

import Link from "next/link";
import { ArrowRight, Building2, Check, FileText, ListTodo, ShieldCheck, Sparkles, Users, Wrench } from "lucide-react";
import { Chip } from "@/components/app/controls";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { intentions, topics } from "@/content/onboarding";
import { formatDate, formatMoney, type AppState } from "@/lib/app-store";
import { btnInk, btnOutline, cn, panel } from "@/lib/ui";
import { AppShell, PROPERTY_ID } from "./app-shell";
import { PageSkeleton } from "./skeletons";

export function PropertyPage() {
  return (
    <AppShell title="Property" skeleton={<PageSkeleton />}>
      {(s) => (s.property ? <PropertyBody s={s} /> : <NoProperty />)}
    </AppShell>
  );
}

export function PropertiesPage() {
  return (
    <AppShell title="Properties" skeleton={<PageSkeleton />}>
      {(s) => {
        const p = s.property;
        if (!p) return <NoProperty />;
        return (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <li className={cn(panel, "overflow-hidden")}>
              <div className="flex aspect-[16/10] items-center justify-center bg-card">
                {s.photos[0]?.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.photos[0].src} alt={`Photo of ${p.street}`} className="size-full object-cover" />
                ) : (
                  <Building2 aria-hidden="true" className="size-10 text-rule" />
                )}
              </div>
              <div className="p-5">
                <h2 className="text-xl">{p.street}</h2>
                <p className="text-[15px] text-muted">
                  {p.suburb} {p.state} {p.postcode}
                </p>
                <p className="mt-2 text-[15px]">
                  {p.type} · {formatMoney(p.value, p.country)} <span className="text-sm text-muted">(your estimate)</span>
                </p>
                <Link href={`/properties/${PROPERTY_ID}`} className={cn(btnInk("sm"), "mt-4")}>
                  Open property <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
                </Link>
              </div>
            </li>
          </ul>
        );
      }}
    </AppShell>
  );
}

function NoProperty() {
  return (
    <div className={cn(panel, "p-10 text-center")}>
      <Building2 aria-hidden="true" className="mx-auto size-10 text-rule" />
      <h2 className="mt-3 text-2xl">No property yet</h2>
      <p className="mt-1 text-[15px] text-muted">Add your first property to start keeping its records.</p>
      <Link href="/onboarding/3" className={cn(btnOutline("md"), "mt-5")}>
        Add your property
      </Link>
    </div>
  );
}

function Section({ title, icon, edit, count, filled, children }: { title: string; icon: React.ReactNode; edit: number; count?: number; filled?: boolean; children: React.ReactNode }) {
  return (
    <section className={panel} aria-label={title}>
      <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
        <span className="text-gold-text">{icon}</span>
        <h3 className="flex-1 font-sans text-base font-semibold tracking-normal">
          {title} {count != null ? <span className="font-normal text-muted">({count})</span> : null}
        </h3>
        <Link href={`/onboarding/${edit}`} className="text-sm font-semibold text-gold-text underline-offset-4 hover:underline">
          {count || filled ? "Edit" : "Add"}
          <span className="sr-only"> {title.toLowerCase()}</span>
        </Link>
      </div>
      <div className="px-5 py-3">{children}</div>
    </section>
  );
}

const Empty = ({ text }: { text: string }) => <p className="py-2 text-[15px] text-muted">{text}</p>;

function PropertyBody({ s }: { s: AppState }) {
  const p = s.property!;
  const intention = intentions.find((i) => i.id === s.intention)?.title ?? "Not set";

  return (
    <div className="space-y-6">
      <section className={cn(panel, "overflow-hidden")}>
        <div className="grid md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="p-6 sm:p-8">
            <p className="text-sm font-semibold text-gold-text">{p.type}</p>
            <h2 className="mt-1 text-[clamp(1.8rem,3.5vw,2.5rem)] leading-tight">{p.street}</h2>
            <p className="text-[17px] text-muted">
              {p.suburb} {p.state} {p.postcode}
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
                  <dt className="text-sm text-muted">{k}</dt>
                  <dd className="text-[17px] font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <Link href="/onboarding/3" className={cn(btnOutline("sm"), "mt-6")}>
              Edit details
            </Link>
          </div>
          <div className="relative flex min-h-56 items-center justify-center bg-card">
            {s.photos[0]?.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.photos[0].src} alt={`Photo of ${p.street}`} className="absolute inset-0 size-full object-cover" />
            ) : (
              <Illustration name={"hero-property" as IllustrationName} className="max-w-[260px] p-6" sizes="260px" />
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Section title="Tasks" icon={<ListTodo aria-hidden="true" className="size-4" />} edit={6} count={s.tasks.length}>
          {s.tasks.length ? (
            <ul className="divide-y divide-line">
              {s.tasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <span className={cn("block text-[15px] font-semibold", t.done && "text-muted line-through")}>{t.title}</span>
                    <span className="text-sm text-muted">
                      {t.category}
                      {t.due ? ` · due ${formatDate(t.due)}` : ""}
                    </span>
                  </span>
                  {t.done ? <Chip tone="success">Done</Chip> : <Chip tone="warning">To do</Chip>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No tasks yet." />
          )}
        </Section>

        <Section title="Repairs" icon={<Wrench aria-hidden="true" className="size-4" />} edit={6} count={s.issues.length}>
          {s.issues.length ? (
            <ul className="divide-y divide-line">
              {s.issues.map((i) => (
                <li key={i.id} className="flex items-start justify-between gap-3 py-2.5">
                  <span>
                    <span className="block text-[15px] font-semibold">{i.title}</span>
                    {i.notes ? <span className="text-sm text-muted">{i.notes}</span> : null}
                  </span>
                  <Chip tone="danger">Open</Chip>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No repairs logged." />
          )}
        </Section>

        <Section title="Safety checks" icon={<ShieldCheck aria-hidden="true" className="size-4" />} edit={6} count={s.compliance.length}>
          {s.compliance.length ? (
            <ul className="divide-y divide-line">
              {s.compliance.map((c) => (
                <li key={c.id} className="py-2.5">
                  <span className="block text-[15px] font-semibold">{c.title}</span>
                  <span className="text-sm text-muted">
                    {[c.kind, c.checked && `checked ${formatDate(c.checked)}`, c.renews && `renews ${formatDate(c.renews)}`].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No safety checks recorded." />
          )}
        </Section>

        <Section title="Documents" icon={<FileText aria-hidden="true" className="size-4" />} edit={6} count={s.documents.length}>
          {s.documents.length ? (
            <ul className="divide-y divide-line">
              {s.documents.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 truncate text-[15px] font-semibold">{d.name}</span>
                  <Chip>{d.kind}</Chip>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No documents yet." />
          )}
        </Section>

        <Section title="People" icon={<Users aria-hidden="true" className="size-4" />} edit={5} count={s.accountant.invited ? 1 : 0}>
          {s.accountant.invited ? (
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block text-[15px] font-semibold">{s.accountant.name}</span>
                <span className="text-sm text-muted">
                  Accountant{s.accountant.firm ? `, ${s.accountant.firm}` : ""} · {s.accountant.email}
                </span>
              </span>
              <Chip tone="warning">Invite sent</Chip>
            </div>
          ) : (
            <Empty text="Only you have access." />
          )}
        </Section>

        <Section title="Area intelligence" icon={<Sparkles aria-hidden="true" className="size-4" />} edit={8} filled={s.intelligence.on}>
          {s.intelligence.on ? (
            <div className="space-y-2 py-2">
              <p className="flex items-center gap-2 text-[15px]">
                <Check aria-hidden="true" className="size-4 text-success-text" /> Watching {p.suburb}, {s.intelligence.frequency.toLowerCase()} updates
              </p>
              <p className="text-sm text-muted">{s.intelligence.topics.map((t) => topics.find((x) => x.id === t)?.title).filter(Boolean).join(", ")}</p>
              <Link href="/onboarding/9" className="inline-block text-sm font-semibold text-gold-text underline-offset-4 hover:underline">
                See your first report
              </Link>
            </div>
          ) : (
            <Empty text={`Off. Turn it on to hear what changes in ${p.suburb}.`} />
          )}
        </Section>
      </div>

      {s.photos.length > 1 ? (
        <section className={cn(panel, "p-5")} aria-label="Photos">
          <h3 className="font-sans text-base font-semibold tracking-normal">Photos ({s.photos.length})</h3>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {s.photos.map((ph) =>
              ph.src ? (
                <li key={ph.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.src} alt={ph.name} className="aspect-[4/3] w-full rounded-lg object-cover" />
                </li>
              ) : null,
            )}
          </ul>
        </section>
      ) : null}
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

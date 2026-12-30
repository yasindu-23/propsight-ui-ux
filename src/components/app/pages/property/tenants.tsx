"use client";

import { useState } from "react";
import { Calendar, DollarSign, Mail, Phone, Plus, Search, Shield, UserCheck, Users } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { formatDate, formatMoney, initials, ofProperty, uid, update, type Tenant } from "@/lib/app-store";
import { daysUntil } from "@/lib/figures";
import { btnGold, btnOutline, cn, input } from "@/lib/ui";
import { Badge, Empty, Kpi, Tabs, card } from "../../kit";
import { ConfirmDelete, FormButtons, formPanel, textBtn, toNumber, useRowState, type SectionProps } from "./shared";

type View = "current" | "history" | "all";

export function Tenants({ s, p, pid }: SectionProps) {
  const [view, setView] = useState<View>("current");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const row = useRowState();
  const list = ofProperty(s.tenants, pid);
  const current = list.filter((t) => t.status === "Current");
  const past = list.filter((t) => t.status === "Past");
  const money = (n: number) => formatMoney(n, p.country);
  const ending = current.filter((t) => t.ends && daysUntil(t.ends) >= 0 && daysUntil(t.ends) <= 60).length;
  const q = query.trim().toLowerCase();
  const shown = (view === "current" ? current : view === "history" ? past : list).filter((t) => !q || `${t.name} ${t.email}`.toLowerCase().includes(q));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Tenants &amp; Leases</h2>
          <p className="mt-0.5 text-xs text-muted">Who lives here, what they pay and when the lease ends.</p>
        </div>
        {!adding ? (
          <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-4" /> Add tenant
          </button>
        ) : null}
      </div>

      {adding ? (
        <TenantForm
          save="Save tenant"
          onCancel={() => setAdding(false)}
          onSave={(v) => {
            update((st) => ({ tenants: [{ id: uid(), ...v, propertyId: pid }, ...st.tenants] }));
            setAdding(false);
            setView(v.status === "Past" ? "history" : "current");
          }}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi icon={Users} label="Active tenants" value={String(current.length)} />
        <Kpi icon={DollarSign} label="Total rent" value={money(current.reduce((n, t) => n + t.rent, 0))} note="A week, across current leases" />
        <Kpi icon={Shield} label="Bond held" value={money(current.reduce((n, t) => n + t.bond, 0))} />
        <Kpi icon={Calendar} label="Leases ending" value={String(ending)} note="In the next 60 days" tone={ending ? "gold" : "muted"} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          label="Tenant view"
          value={view}
          onChange={setView}
          options={[
            { id: "current", label: "Current", count: current.length },
            { id: "history", label: "Lease history", count: past.length },
            { id: "all", label: "All", count: list.length },
          ]}
        />
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search tenants</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
          <input type="search" className={cn(input, "pl-9")} placeholder="Search tenant or email" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      {shown.length ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((t) => (
            <li key={t.id} className={cn(row.editing === t.id && "md:col-span-2")}>
              {row.editing === t.id ? (
                <TenantForm
                  initial={t}
                  save="Save changes"
                  onCancel={() => row.edit(null)}
                  onSave={(v) => {
                    update((st) => ({ tenants: st.tenants.map((x) => (x.id === t.id ? { ...x, ...v, sample: false } : x)) }));
                    row.edit(null);
                  }}
                />
              ) : (
                <TenantCard t={t} money={money} onEdit={() => row.edit(t.id)} onDelete={() => row.del(t.id)}>
                  {row.deleting === t.id ? <ConfirmDelete what="tenant" onNo={() => row.del(null)} onYes={() => update((st) => ({ tenants: st.tenants.filter((x) => x.id !== t.id) }))} /> : null}
                </TenantCard>
              )}
            </li>
          ))}
        </ul>
      ) : q ? (
        <Empty icon={Search} title="No tenants match" text="Try another name or email.">
          <button type="button" className={btnOutline("sm")} onClick={() => setQuery("")}>
            Clear search
          </button>
        </Empty>
      ) : (
        <Empty icon={UserCheck} title={view === "history" ? "No past leases" : "No tenants yet"} text={view === "history" ? "Finished leases will show here." : "Add a tenant to track rent, bond and the lease end date."} />
      )}
    </div>
  );
}

/** `children` replaces the footer (the delete question). */
function TenantCard({ t, money, onEdit, onDelete, children }: { t: Tenant; money: (n: number) => string; onEdit: () => void; onDelete: () => void; children?: React.ReactNode }) {
  const left = t.ends ? daysUntil(t.ends) : null;
  const facts = [
    { icon: DollarSign, k: "Rent", v: t.rent ? `${money(t.rent)} / week` : "Not set" },
    { icon: Shield, k: "Bond", v: t.bond ? money(t.bond) : "None" },
    { icon: Calendar, k: "Lease", v: [t.start, t.ends].filter(Boolean).map(formatDate).join(" – ") || "Not set", wide: true },
  ];
  return (
    <article aria-label={t.name} className={cn(card, "flex h-full flex-col")}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-sm font-semibold text-gold-text">
          {initials(t.name)}
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold tracking-tight">{t.name}</h3>
          <p className="mt-1 flex flex-wrap gap-2">
            <Badge tone={t.status === "Current" ? "good" : "muted"}>{t.status}</Badge>
            {t.status === "Current" && left !== null && left < 0 ? <Badge tone="danger">Lease ended</Badge> : null}
            {t.status === "Current" && left !== null && left >= 0 && left <= 60 ? <Badge tone="gold">Ends in {left} days</Badge> : null}
          </p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-line bg-card p-3 text-xs">
        {facts.map(({ icon: Icon, k, v, wide }) => (
          <div key={k} className={cn(wide && "col-span-2")}>
            <dt className="flex items-center gap-1 text-muted">
              <Icon aria-hidden="true" className="size-3" /> {k}
            </dt>
            <dd className="mt-0.5 font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
        {t.email ? (
          <a href={`mailto:${t.email}`} className="inline-flex items-center gap-1.5 hover:text-ink hover:underline">
            <Mail aria-hidden="true" className="size-3.5" /> {t.email}
          </a>
        ) : null}
        {t.phone ? (
          <a href={`tel:${t.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-ink hover:underline">
            <Phone aria-hidden="true" className="size-3.5" /> {t.phone}
          </a>
        ) : null}
      </div>
      {t.notes ? <p className="mt-3 text-xs text-muted">{t.notes}</p> : null}
      <div className="mt-auto pt-4">
        {children ?? (
          <div className="flex justify-end gap-1 border-t border-line pt-3">
            <button type="button" className={textBtn} onClick={onEdit}>
              Edit<span className="sr-only"> {t.name}</span>
            </button>
            <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={onDelete}>
              Delete<span className="sr-only"> {t.name}</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

type TenantValues = Omit<Tenant, "id" | "propertyId" | "sample">;

function TenantForm({ initial, save, onSave, onCancel }: { initial?: Tenant; save: string; onSave: (v: TenantValues) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    rent: initial?.rent ? String(initial.rent) : "",
    bond: initial?.bond ? String(initial.bond) : "",
    start: initial?.start ?? "",
    ends: initial?.ends ?? "",
    status: initial?.status ?? "Current",
    notes: initial?.notes ?? "",
  });
  const [error, setError] = useState<{ name?: string; ends?: string }>({});
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className={cn(formPanel, "lg:grid-cols-3")}
      aria-label={save}
      onSubmit={(e) => {
        e.preventDefault();
        const bad = { name: f.name.trim() ? undefined : "Add the tenant's name.", ends: f.start && f.ends && f.ends < f.start ? "The lease ends before it starts." : undefined };
        if (bad.name || bad.ends) return setError(bad);
        onSave({ ...f, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), notes: f.notes.trim(), rent: toNumber(f.rent), bond: toNumber(f.bond) });
      }}
    >
      <TextField label="Full name" value={f.name} error={error.name} onChange={set("name")} />
      <TextField label="Email" optional type="email" value={f.email} onChange={set("email")} />
      <TextField label="Phone" optional type="tel" value={f.phone} onChange={set("phone")} />
      <TextField label="Weekly rent" optional inputMode="decimal" value={f.rent} onChange={set("rent")} />
      <TextField label="Bond" optional inputMode="decimal" value={f.bond} onChange={set("bond")} />
      <SelectField label="Status" value={f.status} options={["Current", "Past"]} onChange={(v) => setF({ ...f, status: v === "Past" ? "Past" : "Current" })} />
      <TextField label="Lease starts" optional type="date" value={f.start} onChange={set("start")} />
      <TextField label="Lease ends" optional type="date" value={f.ends} error={error.ends} onChange={set("ends")} />
      <TextField label="Notes" optional value={f.notes} onChange={set("notes")} />
      <FormButtons save={save} onCancel={onCancel} />
    </form>
  );
}

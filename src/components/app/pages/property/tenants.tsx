"use client";

import { useState } from "react";
import { Calendar, CalendarClock, DollarSign, FileText, History, KeyRound, Mail, Pencil, Phone, Plus, RotateCcw, Search, Shield, Trash2, Upload, UserCheck, Users } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { formatDate, formatMoney, initials, ofProperty, uid, update, type DocItem, type Tenant } from "@/lib/app-store";
import { documentKinds, guessKind } from "@/content/onboarding";
import { readNote } from "@/lib/ai-fill";
import { daysUntil } from "@/lib/figures";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn } from "@/lib/ui";
import { AiFill, Badge, Empty, FilterBar, FilterSelect, IconTile, Kpi, Modal, PageHead, SearchBox, SortSelect, Tabs, card, inset } from "../../kit";
import { sizeOf } from "./documents";
import { ConfirmDelete, FormButtons, formPanel, textBtn, today, toNumber, useRowState, type SectionProps } from "./shared";

type View = "current" | "history" | "all";
const ANY_LEASE = "Any lease end";
const LEASES = ["Next 60 days", "Next 6 months", "Ended", "No end date"] as const;
const SORTS = ["Order added", "Name A to Z", "Highest rent", "Lease ends first"] as const;

function leaseMatches(t: Tenant, when: string) {
  if (when === ANY_LEASE) return true;
  if (!t.ends) return when === "No end date";
  const d = daysUntil(t.ends);
  return when === "Ended" ? d < 0 : when === "Next 60 days" ? d >= 0 && d <= 60 : when === "Next 6 months" ? d >= 0 && d <= 183 : false;
}

export function Tenants({ s, p, pid }: SectionProps) {
  const [view, setView] = useState<View>("current");
  const [query, setQuery] = useState("");
  const [lease, setLease] = useState(ANY_LEASE);
  const [sort, setSort] = useState<string>(SORTS[0]);
  const [adding, setAdding] = useState(false);
  const row = useRowState();
  const [papersFor, setPapersFor] = useState<string | null>(null);
  const list = ofProperty(s.tenants, pid);
  const papers = (id: string) => s.documents.filter((d) => d.tenantId === id);
  const papersOf = list.find((t) => t.id === papersFor);
  const current = list.filter((t) => t.status === "Current");
  const past = list.filter((t) => t.status === "Past");
  const money = (n: number) => formatMoney(n, p.country);
  const ending = current.filter((t) => t.ends && daysUntil(t.ends) >= 0 && daysUntil(t.ends) <= 60).length;
  const q = query.trim().toLowerCase();
  const inView = view === "current" ? current : view === "history" ? past : list;
  const shown = inView.filter((t) => (!q || `${t.name} ${t.email}`.toLowerCase().includes(q)) && leaseMatches(t, lease));
  if (sort === "Name A to Z") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "Highest rent") shown.sort((a, b) => b.rent - a.rent);
  if (sort === "Lease ends first") shown.sort((a, b) => (a.ends || "9").localeCompare(b.ends || "9"));
  const filtered = !!q || lease !== ANY_LEASE;
  const clear = () => {
    setQuery("");
    setLease(ANY_LEASE);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHead
        icon={Users}
        title="Tenants & Leases"
        text="Who lives here, what they pay and when the lease ends."
        right={
          !adding ? (
            <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
              <Plus aria-hidden="true" className="size-4" /> Add tenant
            </button>
          ) : null
        }
      />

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
        <Kpi feature icon={DollarSign} label="Total rent" value={money(current.reduce((n, t) => n + t.rent, 0))} note="A week, across current leases" />
        <Kpi icon={Shield} label="Bond held" value={money(current.reduce((n, t) => n + t.bond, 0))} />
        <Kpi icon={Calendar} label="Leases ending" value={String(ending)} note="In the next 60 days" tone={ending ? "gold" : "muted"} />
      </div>

      <div className="space-y-3">
        <Tabs
          label="Tenant view"
          value={view}
          onChange={setView}
          options={[
            { id: "current", label: "Current", icon: KeyRound, count: current.length },
            { id: "history", label: "Lease history", icon: History, count: past.length },
            { id: "all", label: "All", icon: Users, count: list.length },
          ]}
        />
        <FilterBar label="Filter tenants" shown={shown.length} total={inView.length} onClear={filtered ? clear : undefined}>
          <SearchBox label="Search tenants" placeholder="Search tenant or email" value={query} onChange={setQuery} />
          <FilterSelect label="Lease ends" icon={CalendarClock} value={lease} any={ANY_LEASE} options={LEASES} onChange={setLease} />
          <SortSelect value={sort} options={SORTS} onChange={setSort} />
        </FilterBar>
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
                <TenantCard t={t} money={money} papers={papers(t.id).length} onPapers={() => setPapersFor(t.id)} onEdit={() => row.edit(t.id)} onDelete={() => row.del(t.id)}>
                  {row.deleting === t.id ? <ConfirmDelete what="tenant" onNo={() => row.del(null)} onYes={() => update((st) => ({ tenants: st.tenants.filter((x) => x.id !== t.id) }))} /> : null}
                </TenantCard>
              )}
            </li>
          ))}
        </ul>
      ) : filtered ? (
        <Empty icon={Search} title="No tenants match" text="Try another name, email or lease date.">
          <button type="button" className={btnOutline("sm")} onClick={clear}>
            <RotateCcw aria-hidden="true" className="size-3.5" /> Clear filters
          </button>
        </Empty>
      ) : (
        <Empty icon={UserCheck} title={view === "history" ? "No past leases" : "No tenants yet"} text={view === "history" ? "Finished leases will show here." : "Add a tenant to track rent, bond and the lease end date."} />
      )}
      {papersOf ? <PapersPopup t={papersOf} docs={papers(papersOf.id)} pid={pid} onClose={() => setPapersFor(null)} /> : null}
    </div>
  );
}

/** `children` replaces the footer (the delete question). */
function TenantCard({ t, money, papers, onPapers, onEdit, onDelete, children }: { t: Tenant; money: (n: number) => string; papers: number; onPapers: () => void; onEdit: () => void; onDelete: () => void; children?: React.ReactNode }) {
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
          <h3 className="truncate text-lg font-medium">{t.name}</h3>
          <p className="mt-1 flex flex-wrap gap-2">
            <Badge tone={t.status === "Current" ? "good" : "muted"}>{t.status}</Badge>
            {t.status === "Current" && left !== null && left < 0 ? <Badge tone="danger">Lease ended</Badge> : null}
            {t.status === "Current" && left !== null && left >= 0 && left <= 60 ? <Badge tone="gold">Ends in {left} days</Badge> : null}
          </p>
        </div>
      </div>
      <dl className={cn(inset, "mt-4 grid grid-cols-2 gap-3 p-4 text-xs")}>
        {facts.map(({ icon: Icon, k, v, wide }) => (
          <div key={k} className={cn(wide && "col-span-2")}>
            <dt className="flex items-center gap-1 text-muted">
              <Icon aria-hidden="true" className="size-3.5" /> {k}
            </dt>
            <dd className="mt-0.5 text-sm font-medium">{v}</dd>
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
          <div className="flex flex-wrap justify-end gap-1 border-t border-line pt-3">
            <button type="button" aria-haspopup="dialog" className={cn(btnOutline("sm"), "mr-auto")} onClick={onPapers}>
              <FileText aria-hidden="true" className="size-3.5" /> Documents{papers ? ` (${papers})` : ""}
            </button>
            <button type="button" className={textBtn} onClick={onEdit}>
              <Pencil aria-hidden="true" className="size-3.5" /> Edit<span className="sr-only"> {t.name}</span>
            </button>
            <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={onDelete}>
              <Trash2 aria-hidden="true" className="size-3.5" /> Delete<span className="sr-only"> {t.name}</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

type TenantValues = Omit<Tenant, "id" | "propertyId" | "sample">;

/** The lease, condition report and other papers of one tenant. They show in Documents too. */
function PapersPopup({ t, docs, pid, onClose }: { t: Tenant; docs: DocItem[]; pid: string; onClose: () => void }) {
  const add = (files: File[]) =>
    update((st) => ({
      documents: [
        ...st.documents,
        ...files.map((f) => {
          const kind = guessKind(f.name);
          return { id: uid(), name: f.name, size: f.size, kind: documentKinds.includes(kind) && kind !== "Other" ? kind : "Lease", tenantId: t.id, propertyId: pid };
        }),
      ],
    }));
  return (
    <Modal icon={FileText} title="Tenant documents" text={t.name} onClose={onClose}>
      {docs.length ? (
        <ul className="divide-y divide-line">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3">
              <IconTile icon={iconOf(d.kind)} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{d.name}</span>
                <span className="block text-xs text-muted">
                  {d.kind}, {sizeOf(d.size)}
                </span>
              </span>
              <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={() => update((st) => ({ documents: st.documents.filter((x) => x.id !== d.id) }))}>
                <Trash2 aria-hidden="true" className="size-3.5" /> Remove<span className="sr-only"> {d.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No documents yet. Add the signed lease or the condition report.</p>
      )}
      <label className="mt-4 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-rule bg-card p-4 text-center text-sm font-medium transition-colors hover:border-gold has-focus-visible:ring-2 has-focus-visible:ring-gold">
        <Upload aria-hidden="true" className="size-5" /> Choose files to add
        <input
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic"
          className="sr-only"
          onChange={(e) => {
            add(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </label>
      <p className="mt-2 text-xs text-muted">Demo: the file name and size are saved, not the file.</p>
    </Modal>
  );
}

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
      {!initial ? (
        <AiFill
          example="Sam Nguyen, sam@example.com, 1 January to 31 December, $720 a week"
          onFill={(note) => {
            const n = readNote(note, "future");
            const bond = note.match(/bond\D{0,6}([\d,]+)/i)?.[1];
            const rent = readNote(note.replace(/,?\s*bond\D{0,6}[\d,]+/i, ""), "future").amount;
            const [start, ends] = n.dates;
            setF({
              ...f,
              name: note.split(/[,\n]| moving| is | from /i)[0].trim() || f.name,
              email: n.email || f.email,
              phone: n.phone || f.phone,
              rent: rent ? String(n.repeats === "Monthly" ? Math.round((Number(rent) * 12) / 52) : n.repeats === "Fortnightly" ? Number(rent) / 2 : rent) : f.rent,
              bond: bond?.replaceAll(",", "") ?? f.bond,
              start: start ?? f.start,
              // "1 January to 31 December": the end is the one after the start.
              ends: ends ? (start && ends < start ? `${Number(ends.slice(0, 4)) + 1}${ends.slice(4)}` : ends) : f.ends,
              status: ends && ends < today() ? f.status : "Current",
            });
            setError({});
          }}
        />
      ) : null}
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

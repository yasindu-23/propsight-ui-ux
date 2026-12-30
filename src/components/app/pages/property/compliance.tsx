"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, LayoutGrid, List, ListPlus, Plus, Search, ShieldCheck } from "lucide-react";
import { Dropdown, SelectField, TextField } from "@/components/app/controls";
import { complianceKinds } from "@/content/onboarding";
import { formatDate, ofProperty, uid, update, type AppState, type ComplianceItem } from "@/lib/app-store";
import { daysUntil } from "@/lib/figures";
import { btnGold, btnOutline, cn, input } from "@/lib/ui";
import { Badge, Empty, SectionTitle, ViewToggle, card, moreLink } from "../../kit";
import { ConfirmDelete, FormButtons, formPanel, textBtn, useRowState, type SectionProps } from "./shared";

type CheckValues = Pick<ComplianceItem, "title" | "kind" | "checked" | "renews">;
const RENEWS = ["Any time", "Overdue", "Next 30 days", "Next 90 days"] as const;
type Renews = (typeof RENEWS)[number];

/** Days until renewal, or null when the check has no renewal date. */
const left = (c: ComplianceItem) => (c.renews ? daysUntil(c.renews) : null);

function RenewBadge({ c }: { c: ComplianceItem }) {
  const d = left(c);
  if (d === null) return <Badge>No renewal date</Badge>;
  if (d < 0) return <Badge tone="danger">Overdue</Badge>;
  if (d <= 30) return <Badge tone="gold">{d === 0 ? "Renews today" : `Renews in ${d} ${d === 1 ? "day" : "days"}`}</Badge>;
  return <Badge tone="good">Renews {formatDate(c.renews)}</Badge>;
}

/** Low, medium or high, from the soonest renewals. */
function Risk({ list }: { list: ComplianceItem[] }) {
  const overdue = list.filter((c) => (left(c) ?? 1) < 0).length;
  const soon = list.filter((c) => (left(c) ?? 99) >= 0 && (left(c) ?? 99) <= 30).length;
  const n = (x: number) => `${x} ${x === 1 ? "check" : "checks"}`;
  return (
    <p role="status" className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {overdue ? <Badge tone="danger">High risk · {overdue}</Badge> : soon ? <Badge tone="gold">Medium risk · {soon}</Badge> : <Badge tone="good">Low risk · 0</Badge>}
      {overdue ? `${n(overdue)} overdue. Book as soon as you can.` : soon ? `${n(soon)} due to renew in the next 30 days.` : "Nothing renews in the next 30 days."}
    </p>
  );
}

export function Compliance({ s, pid }: SectionProps) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [when, setWhen] = useState<Renews>("Any time");
  const row = useRowState();
  const list = ofProperty(s.compliance, pid).sort((a, b) => (a.renews || "9").localeCompare(b.renews || "9"));
  const q = query.trim().toLowerCase();
  const shown = list.filter((c) => {
    if (q && !`${c.title} ${c.kind}`.toLowerCase().includes(q)) return false;
    const d = left(c);
    if (when === "Any time") return true;
    if (d === null) return false;
    return when === "Overdue" ? d < 0 : d >= 0 && d <= (when === "Next 30 days" ? 30 : 90);
  });

  const add = (
    <button type="button" className={btnGold("sm")} onClick={() => setAdding(true)}>
      <Plus aria-hidden="true" className="size-3.5" /> Add compliance
    </button>
  );
  const form = adding ? (
    <CheckForm
      save="Save check"
      onCancel={() => setAdding(false)}
      onSave={(v) => {
        update((st) => ({ compliance: [...st.compliance, { id: uid(), ...v, propertyId: pid }] }));
        setAdding(false);
      }}
    />
  ) : null;

  if (!list.length)
    return (
      form ?? (
        <Empty icon={ShieldCheck} title="No safety checks yet" text="Add smoke alarm, gas or electrical checks and we'll remind you before they renew.">
          {add}
        </Empty>
      )
    );

  return (
    <section aria-label="Compliance" className={cn(card, "space-y-4")}>
      <SectionTitle icon={ShieldCheck} title="Compliance" right={!adding ? add : null} />
      <Risk list={list} />
      {form}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1">
          <span className="sr-only">Search compliance</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
          <input type="search" className={cn(input, "pl-9")} placeholder="Search by name or type" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="w-40">
          <Dropdown label="Renews" hideLabel compact value={when} options={RENEWS} onChange={(v) => setWhen((v || "Any time") as Renews)} />
        </div>
        <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
      </div>

      {shown.length ? (
        <ul className={cn("grid grid-cols-1 gap-3", layout === "grid" && "sm:grid-cols-2 xl:grid-cols-3")}>
          {shown.map((c) => (
            <li key={c.id} className={cn(row.editing === c.id && "sm:col-span-full")}>
              {row.editing === c.id ? (
                <CheckForm
                  initial={c}
                  save="Save changes"
                  onCancel={() => row.edit(null)}
                  onSave={(v) => {
                    update((st) => ({ compliance: st.compliance.map((x) => (x.id === c.id ? { ...x, ...v, sample: false } : x)) }));
                    row.edit(null);
                  }}
                />
              ) : (
                <div className={cn("flex h-full flex-wrap justify-between gap-3 rounded-xl border border-line bg-card p-4", layout === "grid" ? "flex-col" : "items-center")}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{c.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{[c.kind !== c.title ? c.kind : "", c.checked ? `Checked ${formatDate(c.checked)}` : "Not checked yet"].filter(Boolean).join(" · ")}</p>
                    <p className="mt-2">
                      <RenewBadge c={c} />
                    </p>
                  </div>
                  {row.deleting === c.id ? (
                    <ConfirmDelete what="check" onNo={() => row.del(null)} onYes={() => update((st) => ({ compliance: st.compliance.filter((x) => x.id !== c.id) }))} />
                  ) : (
                    <div className="flex flex-wrap items-center gap-1">
                      <AddTask s={s} pid={pid} c={c} />
                      <button type="button" className={textBtn} onClick={() => row.edit(c.id)} aria-label={`Edit ${c.title}`}>
                        Edit
                      </button>
                      <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={() => row.del(c.id)} aria-label={`Delete ${c.title}`}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">
          No checks match.{" "}
          <button
            type="button"
            className={moreLink}
            onClick={() => {
              setQuery("");
              setWhen("Any time");
            }}
          >
            Clear filters
          </button>
        </p>
      )}
    </section>
  );
}

/** Makes a renewal task straight away, and only once. */
function AddTask({ s, pid, c }: { s: AppState; pid: string; c: ComplianceItem }) {
  const title = `Renew ${c.title}`;
  if (ofProperty(s.tasks, pid).some((t) => t.title === title && !t.done))
    return (
      <span className="inline-flex h-10 items-center gap-1.5 text-xs text-muted sm:h-8">
        <Check aria-hidden="true" className="size-3.5 text-gold-text" />
        <Link href="/tasks" className={moreLink}>
          View task
        </Link>
      </span>
    );
  return (
    <button
      type="button"
      className={btnOutline("sm")}
      aria-label={`Add a task to renew ${c.title}`}
      onClick={() => update((st) => ({ tasks: [...st.tasks, { id: uid(), title, category: "Compliance", due: c.renews, priority: (left(c) ?? 1) < 0 ? "High" : "Medium", propertyId: pid, done: false }] }))}
    >
      <ListPlus aria-hidden="true" className="size-3.5" /> Add task
    </button>
  );
}

function CheckForm({ initial, save, onSave, onCancel }: { initial?: CheckValues; save: string; onSave: (v: CheckValues) => void; onCancel: () => void }) {
  const [f, setF] = useState<CheckValues>({ kind: initial?.kind ?? complianceKinds[0], title: initial?.title ?? "", checked: initial?.checked ?? "", renews: initial?.renews ?? "" });
  const [error, setError] = useState("");
  return (
    <form
      className={formPanel}
      aria-label={save}
      onSubmit={(e) => {
        e.preventDefault();
        if (f.checked && f.renews && f.renews < f.checked) return setError("The renewal date is before the check date.");
        onSave({ ...f, title: f.title.trim() || f.kind });
      }}
    >
      <SelectField label="Type of check" value={f.kind} options={complianceKinds} onChange={(v) => setF({ ...f, kind: v || f.kind })} />
      <TextField label="Name" optional value={f.title} placeholder={f.kind} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <TextField label="Last checked" optional type="date" value={f.checked} onChange={(e) => setF({ ...f, checked: e.target.value })} />
      <TextField label="Renews" optional type="date" value={f.renews} error={error} onChange={(e) => setF({ ...f, renews: e.target.value })} />
      <FormButtons save={save} onCancel={onCancel} />
    </form>
  );
}

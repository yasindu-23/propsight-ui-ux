"use client";

import Link from "next/link";
import { useState } from "react";
import { BellRing, CalendarClock, Check, CircleAlert, History, LayoutGrid, List, ListPlus, Plus, ShieldCheck, Tag } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { pickKind, readNote } from "@/lib/ai-fill";
import { complianceKinds } from "@/content/onboarding";
import { formatDate, ofProperty, uid, update, type AppState, type ComplianceItem } from "@/lib/app-store";
import { daysUntil } from "@/lib/figures";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn } from "@/lib/ui";
import { AiFill, Badge, Empty, FilterBar, FilterSelect, IconTile, Modal, SearchBox, SectionTitle, Tabs, ViewToggle, card, inset, moreLink } from "../../kit";
import { ConfirmDelete, FormButtons, RowActions, formPanel, iconBtn, today, useRowState, type SectionProps } from "./shared";

type CheckValues = Pick<ComplianceItem, "title" | "kind" | "checked" | "renews">;
const RENEWS = ["Any time", "Overdue", "Next 30 days", "Next 90 days"] as const;
type Renews = (typeof RENEWS)[number];
const ANY_KIND = "All types";
type State = "all" | "overdue" | "soon" | "fine";

/** Days until renewal, or null when the check has no renewal date. */
const left = (c: ComplianceItem) => (c.renews ? daysUntil(c.renews) : null);

const stateOf = (c: ComplianceItem): Exclude<State, "all"> => {
  const d = left(c);
  return d === null || d > 30 ? "fine" : d < 0 ? "overdue" : "soon";
};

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
    <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {overdue ? <Badge tone="danger" icon={CircleAlert}>High risk</Badge> : soon ? <Badge tone="gold" icon={BellRing}>Medium risk</Badge> : <Badge tone="good" icon={ShieldCheck}>Low risk</Badge>}
      {overdue ? `${n(overdue)} overdue. Book as soon as you can.` : soon ? `${n(soon)} due to renew in the next 30 days.` : "Nothing renews in the next 30 days."}
    </p>
  );
}

export function Compliance({ s, pid }: SectionProps) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [when, setWhen] = useState<Renews>("Any time");
  const [kind, setKind] = useState(ANY_KIND);
  const [state, setState] = useState<State>("all");
  const row = useRowState();
  const [popup, setPopup] = useState<{ id: string; show: "complete" | "history" } | null>(null);
  const list = ofProperty(s.compliance, pid).sort((a, b) => (a.renews || "9").localeCompare(b.renews || "9"));
  const q = query.trim().toLowerCase();
  const shown = list.filter((c) => {
    if (q && !`${c.title} ${c.kind}`.toLowerCase().includes(q)) return false;
    if (kind !== ANY_KIND && c.kind !== kind) return false;
    if (state !== "all" && stateOf(c) !== state) return false;
    const d = left(c);
    if (when === "Any time") return true;
    if (d === null) return false;
    return when === "Overdue" ? d < 0 : d >= 0 && d <= (when === "Next 30 days" ? 30 : 90);
  });
  const open = list.find((c) => c.id === popup?.id);
  const count = (st: State) => list.filter((c) => st === "all" || stateOf(c) === st).length;
  const filtered = !!q || when !== "Any time" || kind !== ANY_KIND || state !== "all";
  const clear = () => {
    setQuery("");
    setWhen("Any time");
    setKind(ANY_KIND);
    setState("all");
  };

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
        <Empty icon={ShieldCheck} art="security" title="No safety checks yet" text="Add smoke alarm, gas or electrical checks and we'll remind you before they renew.">
          {add}
        </Empty>
      )
    );

  return (
    <section aria-label="Compliance" className={cn(card, "space-y-4")}>
      <SectionTitle icon={ShieldCheck} title="Compliance" right={!adding ? add : null} />
      <Risk list={list} />
      {form}
      <Tabs
        label="Status"
        value={state}
        onChange={setState}
        options={[
          { id: "all", label: "All", icon: LayoutGrid, count: count("all") },
          { id: "overdue", label: "Overdue", icon: CircleAlert, count: count("overdue") },
          { id: "soon", label: "Due soon", icon: BellRing, count: count("soon") },
          { id: "fine", label: "Up to date", icon: ShieldCheck, count: count("fine") },
        ]}
      />
      <FilterBar label="Filter compliance" shown={shown.length} total={list.length} onClear={filtered ? clear : undefined}>
        <SearchBox label="Search compliance" placeholder="Search by name or type" value={query} onChange={setQuery} />
        <FilterSelect label="Type" icon={Tag} value={kind} any={ANY_KIND} options={[...new Set(list.map((c) => c.kind))]} optionIcon={(o) => iconOf(o, ShieldCheck)} onChange={setKind} />
        <FilterSelect label="Renews" icon={CalendarClock} value={when} any="Any time" options={RENEWS.slice(1)} onChange={(v) => setWhen(v as Renews)} />
        <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
      </FilterBar>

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
                <div className={cn(inset, "flex h-full flex-wrap justify-between gap-3 p-4", layout === "grid" ? "flex-col" : "items-center")}>
                  <div className="flex min-w-0 items-start gap-3">
                    <IconTile icon={iconOf(c.kind, ShieldCheck)} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{[c.kind !== c.title ? c.kind : "", c.checked ? `Checked ${formatDate(c.checked)}` : "Not checked yet"].filter(Boolean).join(". ")}</p>
                      <p className="mt-2">
                        <RenewBadge c={c} />
                      </p>
                    </div>
                  </div>
                  {row.deleting === c.id ? (
                    <ConfirmDelete what="check" onNo={() => row.del(null)} onYes={() => update((st) => ({ compliance: st.compliance.filter((x) => x.id !== c.id) }))} />
                  ) : (
                    <div className="flex flex-wrap items-center gap-1">
                      <button type="button" aria-haspopup="dialog" className={cn(btnOutline("sm"), "mr-1")} onClick={() => setPopup({ id: c.id, show: "complete" })}>
                        <Check aria-hidden="true" className="size-3.5" /> Mark complete<span className="sr-only">: {c.title}</span>
                      </button>
                      <AddTask s={s} pid={pid} c={c} />
                      <span className="ml-auto flex items-center">
                        <button type="button" aria-haspopup="dialog" className={iconBtn} title="Past checks" onClick={() => setPopup({ id: c.id, show: "history" })} aria-label={`Past checks of ${c.title}`}>
                          <History aria-hidden="true" className="size-4" />
                        </button>
                        <RowActions name={c.title} onEdit={() => row.edit(c.id)} onDelete={() => row.del(c.id)} />
                      </span>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-sm text-muted">No checks match these filters.</p>
      )}
      {open && popup?.show === "complete" ? <CompletePopup c={open} onClose={() => setPopup(null)} /> : null}
      {open && popup?.show === "history" ? <HistoryPopup c={open} onClose={() => setPopup(null)} /> : null}
    </section>
  );
}

/** How far ahead the next renewal is suggested, when the last one doesn't say. */
const YEAR = 365;
const addDays = (isoDate: string, n: number) => {
  const d = new Date(isoDate + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The check was done: today's date and the next renewal go on the record, and the old ones move to its history. */
function CompletePopup({ c, onClose }: { c: ComplianceItem; onClose: () => void }) {
  const gap = c.checked && c.renews ? Math.round((Date.parse(c.renews) - Date.parse(c.checked)) / 86_400_000) : YEAR;
  const [f, setF] = useState({ checked: today(), renews: addDays(today(), gap > 0 ? gap : YEAR), notes: "" });
  const [error, setError] = useState("");
  return (
    <Modal icon={ShieldCheck} title="Mark as complete" text={c.title} onClose={onClose}>
      <form
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.checked) return setError("Add the date it was checked.");
          if (f.renews && f.renews < f.checked) return setError("The renewal date is before the check date.");
          const past = c.checked ? [{ id: uid(), checked: c.checked, renews: c.renews, notes: c.notes ?? "" }] : [];
          update((st) => ({
            compliance: st.compliance.map((x) => (x.id === c.id ? { ...x, checked: f.checked, renews: f.renews, notes: f.notes.trim(), sample: false, history: [...past, ...(x.history ?? [])] } : x)),
            // The renewal task for this check is done too.
            tasks: st.tasks.map((t) => (t.title === `Renew ${c.title}` && t.propertyId === c.propertyId ? { ...t, done: true } : t)),
          }));
          onClose();
        }}
      >
        <TextField label="Checked on" type="date" value={f.checked} onChange={(e) => setF({ ...f, checked: e.target.value })} />
        <TextField label="Next renewal" optional type="date" value={f.renews} error={error} onChange={(e) => setF({ ...f, renews: e.target.value })} />
        <TextField className="sm:col-span-2" label="Notes" optional placeholder="Certificate number, who did it" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        <FormButtons save="Mark complete" onCancel={onClose} />
      </form>
    </Modal>
  );
}

function HistoryPopup({ c, onClose }: { c: ComplianceItem; onClose: () => void }) {
  const list = [...(c.checked ? [{ id: "now", checked: c.checked, renews: c.renews, notes: c.notes ?? "" }] : []), ...(c.history ?? [])];
  return (
    <Modal icon={History} title="Past checks" text={c.title} onClose={onClose}>
      {list.length ? (
        <ol className="ml-1.5 space-y-6 border-l border-line pl-6 pt-1">
          {list.map((h) => (
            <li key={h.id} className="relative">
              <span aria-hidden="true" className={cn("absolute -left-[30px] top-1.5 size-[11px] rounded-full border-2 border-white ring-1", h.id === "now" ? "bg-gold ring-gold" : "bg-stone ring-rule")} />
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                Checked {formatDate(h.checked)} {h.id === "now" ? <Badge tone="gold">Current</Badge> : null}
              </p>
              {h.renews ? <p className="mt-0.5 text-sm text-muted">Good until {formatDate(h.renews)}</p> : null}
              {h.notes ? <p className="mt-1 text-sm">{h.notes}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">No checks recorded yet. Press Mark complete when it&apos;s done.</p>
      )}
    </Modal>
  );
}

const kindWords: Record<string, RegExp> = { "Smoke alarm": /smoke/i, "Gas safety": /gas/i, "Electrical safety": /electric/i, "Pool fence": /pool/i, Insurance: /insur/i, "Strata compliance": /strata/i };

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
      {!initial ? (
        <AiFill
          example="Smoke alarms checked on 5 December, due in 12 months"
          onFill={(note) => {
            const n = readNote(note, "past");
            const [checked = f.checked] = n.dates;
            // The due date is ahead, so it is read again with that in mind.
            const due = readNote(note, "future").dates.find((d) => d > checked && d > today());
            setF({ ...f, kind: pickKind(note, kindWords, f.kind), checked: checked > today() ? f.checked : checked, renews: due ?? f.renews });
            setError("");
          }}
        />
      ) : null}
      <SelectField label="Type of check" value={f.kind} options={complianceKinds} onChange={(v) => setF({ ...f, kind: v || f.kind })} />
      <TextField label="Name" optional value={f.title} placeholder={f.kind} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <TextField label="Last checked" optional type="date" value={f.checked} onChange={(e) => setF({ ...f, checked: e.target.value })} />
      <TextField label="Renews" optional type="date" value={f.renews} error={error} onChange={(e) => setF({ ...f, renews: e.target.value })} />
      <FormButtons save={save} onCancel={onCancel} />
    </form>
  );
}

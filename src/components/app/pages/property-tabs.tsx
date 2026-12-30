"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, FileText, ImageIcon, LayoutGrid, List, ListPlus, Pencil, Plus, Search, ShieldCheck, Sparkles, Trash2, Undo2, Upload, UserPlus, Wrench } from "lucide-react";
import { Chip, Dropdown, SelectField, Switch, TextField } from "@/components/app/controls";
import { complianceKinds, documentKinds, frequencies, guessKind, sampleReport, taskCategories, topics } from "@/content/onboarding";
import {
  formatDate,
  formatMoney,
  getProperty,
  getState,
  ofProperty,
  uid,
  update,
  type AppState,
  type ComplianceItem,
  type Country,
  type ExtraProperty,
  type IssueItem,
  type PhotoItem,
} from "@/lib/app-store";
import { btnGold, btnInk, btnOutline, cn, focusRing, input, label as labelCls, panel } from "@/lib/ui";
import { PROPERTY_FEATURES, isUnlocked, sectionHref } from "@/lib/unlocks";
import { useRouter } from "next/navigation";
import { personalFigures, tidy } from "../steps/report-personal";
import { shrinkImage } from "../steps/required-steps";

/*
 * Property page tabs (owner, 19 Dec 2026: "every layout and tab staging has must be in the UI, even as a demo").
 * Same tabs and order as staging (/app/properties/{id}/…): Overview, Financials, Tenants, Maintenance,
 * Compliance, Documents, Gallery, Team, Insights, Area intelligence. Staging bugs are fixed on purpose:
 * documents open on the tab that has files (staging hid the lease under "Other"), no "NaN %", and the
 * estimate never shows an internal source name. Anything that would need a backend is a clear demo state.
 *
 * Every tab shows one property (`pid`) and only its records. Records are added, edited and removed right
 * in their tab (owner, 19 Dec 2026), never by a detour back to setup.
 */

/** Same names and order as the sidebar (src/lib/unlocks.ts), so a section is called the same everywhere. */
export const TABS = [
  { id: "overview", label: "Overview" },
  { id: "documents", label: "Documents" },
  { id: "maintenance", label: "Repairs" },
  { id: "compliance", label: "Safety checks" },
  { id: "financials", label: "Money" },
  { id: "tenants", label: "Tenants" },
  { id: "gallery", label: "Photos" },
  { id: "team", label: "Team" },
  { id: "insights", label: "Insights" },
  { id: "area", label: "Area intelligence" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v);

type TabProps = { s: AppState; p: ExtraProperty; pid: string };

export function PropertyTabs({ s, pid, tab: tabIn }: { s: AppState; pid: string; tab: string }) {
  // Each section is its own page now (/properties/{id}/compliance), like staging; the route says which one.
  const tab: TabId = isTab(tabIn) ? tabIn : "overview";
  const router = useRouter();
  const pick = (id: TabId) => router.push(sectionHref(pid, id));

  const p = getProperty(s, pid);
  if (!p) return <Empty text="This property could not be found." />;
  const props: TabProps = { s, p, pid };

  return (
    <div id="property-sections" className="scroll-mt-20">
      {/* Phones and tablets only: on desktop the sidebar lists these sections already. */}
      <div id="property-tabs" className="-mx-4 scroll-mt-20 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0 lg:hidden">
        <nav aria-label="Property sections" className="flex min-w-max gap-1">
          {TABS.filter((t) => t.id === tab || PROPERTY_FEATURES.some((f) => f.tab === t.id && isUnlocked(s, f))).map((t) => (
            <Link
              key={t.id}
              href={sectionHref(pid, t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center whitespace-nowrap px-3.5 text-[15px] transition-colors",
                focusRing,
                tab === t.id ? "font-semibold text-ink" : "text-muted hover:text-ink",
              )}
            >
              {t.label}
              <span aria-hidden="true" className={cn("absolute inset-x-2 -bottom-px h-[3px] rounded-full", tab === t.id ? "bg-gold" : "bg-transparent")} />
            </Link>
          ))}
        </nav>
      </div>

      {/* Keyed by property, so open forms and local lists reset when the owner switches property. */}
      <div key={pid + tab} className="ps-step-in pt-6 lg:pt-0">
        {tab === "overview" ? <Overview {...props} go={pick} /> : null}
        {tab === "financials" ? <Financials {...props} /> : null}
        {tab === "tenants" ? <Tenants {...props} /> : null}
        {tab === "maintenance" ? <Maintenance {...props} /> : null}
        {tab === "compliance" ? <Compliance {...props} /> : null}
        {tab === "documents" ? <Documents {...props} /> : null}
        {tab === "gallery" ? <Gallery {...props} /> : null}
        {tab === "team" ? <Team {...props} /> : null}
        {tab === "insights" ? <Insights {...props} /> : null}
        {tab === "area" ? <Area {...props} /> : null}
      </div>
    </div>
  );
}

/* ---------- small shared pieces ---------- */

function Card({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn(panel, className)} aria-label={title}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h3 className="font-sans text-base font-semibold tracking-normal">{title}</h3>
        {action}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

const Empty = ({ text }: { text: string }) => <p className="py-2 text-[15px] text-body">{text}</p>;

function Stat({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="rounded-[var(--radius)] border border-line bg-white px-4 py-3">
      <p className="text-sm text-body">{k}</p>
      <p className="mt-0.5 text-2xl font-bold tabular-nums text-ink">{v}</p>
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-[var(--radius)] border border-line bg-white p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={cn("h-9 rounded-[var(--radius)] px-3.5 text-sm transition-colors", focusRing, value === o ? "bg-peach font-semibold text-ink" : "text-body hover:text-ink")}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

const iconBtn = cn("inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] text-muted transition-colors hover:bg-card hover:text-ink", focusRing);
const textBtn = cn("h-9 rounded-[var(--radius)] px-3 text-[15px] text-muted hover:text-ink", focusRing);

/** Edit and delete icons for a row. `name` makes the labels say which record they act on. */
function RowActions({ name, onEdit, onDelete }: { name: string; onEdit?: () => void; onDelete: () => void }) {
  return (
    <span className="flex shrink-0 items-center">
      {onEdit ? (
        <button type="button" className={iconBtn} onClick={onEdit} aria-label={`Edit ${name}`} title="Edit">
          <Pencil aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      <button type="button" className={iconBtn} onClick={onDelete} aria-label={`Delete ${name}`} title="Delete">
        <Trash2 aria-hidden="true" className="size-4" />
      </button>
    </span>
  );
}

/** Inline "are you sure" in place of a row: no browser pop-ups. */
function ConfirmDelete({ what, onYes, onNo }: { what: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="group" aria-label={`Delete this ${what}?`} className="flex flex-wrap items-center gap-2 rounded-[var(--radius)] bg-peach px-3 py-2">
      <span className="mr-auto text-[15px] font-semibold text-ink">Delete this {what}?</span>
      <button type="button" className={btnInk("sm")} onClick={onYes}>
        Yes, delete
      </button>
      <button type="button" className={btnOutline("sm")} onClick={onNo}>
        Cancel
      </button>
    </div>
  );
}

/** Save + Cancel at the end of an inline form. The add form's save is the tab's one gold button. */
function FormButtons({ save, gold, onCancel }: { save: string; gold?: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:col-span-full">
      <button type="submit" className={gold ? btnGold("md") : btnInk("md")}>
        {save}
      </button>
      <button type="button" className={textBtn} onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

/** Rows being edited or deleted, one at a time. */
function useRowState() {
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  return {
    editing,
    deleting,
    edit: (id: string | null) => {
      setDeleting(null);
      setEditing(id);
    },
    del: (id: string | null) => {
      setEditing(null);
      setDeleting(id);
    },
  };
}

/* ---------- Overview ---------- */

function Overview({ s, pid, go }: TabProps & { go: (t: TabId) => void }) {
  const open = ofProperty(s.tasks, pid).filter((t) => !t.done);
  const issues = ofProperty(s.issues, pid);
  const docs = ofProperty(s.documents, pid);
  const next = ofProperty(s.compliance, pid)
    .filter((c) => c.renews)
    .sort((a, b) => a.renews.localeCompare(b.renews))[0];
  const [adding, setAdding] = useState(false);
  const blank = { title: "", category: taskCategories[0], due: "" };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat k="Open tasks" v={String(open.length)} />
        <Stat k="Open repairs" v={String(issues.length)} />
        <Stat k="Documents" v={String(docs.length)} />
        <Stat k="Next renewal" v={next ? formatDate(next.renews) : "None"} note={next?.title} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Reminders and tasks"
          action={
            <button type="button" onClick={() => go("maintenance")} className="text-sm font-semibold text-gold-text hover:underline">
              Repairs
            </button>
          }
        >
          {adding ? (
            <form
              className="mb-4 grid gap-3 rounded-[var(--radius)] border border-line bg-white p-4 sm:grid-cols-2"
              aria-label="Add a task"
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.title.trim()) return setError("Say what needs doing.");
                update((st) => ({ tasks: [...st.tasks, { id: uid(), title: form.title.trim(), category: form.category, due: form.due, done: false, priority: "Medium", propertyId: pid }] }));
                setForm(blank);
                setError("");
                setAdding(false);
              }}
            >
              <TextField className="sm:col-span-2" label="Task" value={form.title} placeholder="e.g. Renew landlord insurance" error={error} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <SelectField label="Category" value={form.category} options={taskCategories} onChange={(v) => setForm({ ...form, category: v })} />
              <TextField label="Due" optional type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
              <FormButtons
                save="Save task"
                gold
                onCancel={() => {
                  setAdding(false);
                  setError("");
                }}
              />
            </form>
          ) : null}
          {open.length ? (
            <ul className="divide-y divide-line">
              {open.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <span className="block text-[15px] font-semibold">{t.title}</span>
                    <span className="text-sm text-body">
                      {t.category}
                      {t.due ? ` · due ${formatDate(t.due)}` : ""}
                    </span>
                  </span>
                  <Chip tone="gold">To do</Chip>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="Nothing to do for this property right now." />
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {!adding ? (
              <button type="button" className={btnGold("sm")} onClick={() => setAdding(true)}>
                <ListPlus aria-hidden="true" className="size-4" /> Add a task
              </button>
            ) : null}
            <Link href="/tasks" className={btnOutline("sm")}>
              All tasks <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
            </Link>
          </div>
        </Card>
        <Card title="Your AI report">
          <p className="text-[15px] text-body">A report written for this home: value range, rent, how it compares with the suburb, and what to do next.</p>
          <Link href="/report" className={cn(btnInk("md"), "mt-4")}>
            Open your report <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
          </Link>
          {s.intelligence.on ? <p className="mt-3 text-sm text-body">Updated {s.intelligence.frequency.toLowerCase()}.</p> : null}
        </Card>
      </div>
    </div>
  );
}

/* ---------- Financials (demo, kept in this visit only) ---------- */

type Money = { id: string; what: string; amount: number; date: string };

function Financials({ s, p }: TabProps) {
  const country = p.country;
  const [view, setView] = useState<"Income" | "Expenses" | "Home loan" | "Profit" | "Reports">("Income");
  const [year, setYear] = useState("2026");
  const [income, setIncome] = useState<Money[]>([]);
  const [expenses, setExpenses] = useState<Money[]>([]);
  const inTotal = income.reduce((a, b) => a + b.amount, 0);
  const outTotal = expenses.reduce((a, b) => a + b.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Financial view" value={view} options={["Income", "Expenses", "Home loan", "Profit", "Reports"] as const} onChange={setView} />
        <div className="flex items-center gap-2 text-sm text-body">
          <span aria-hidden="true">Financial year</span>
          <div className="w-28">
            <Dropdown label="Financial year" hideLabel compact value={year} onChange={setYear} options={["2026", "2025", "2024"]} />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat k="Income" v={formatMoney(inTotal, country)} note={`FY ${year}`} />
        <Stat k="Expenses" v={formatMoney(outTotal, country)} note={`FY ${year}`} />
        <Stat k="Profit" v={formatMoney(inTotal - outTotal, country)} note="Before tax" />
      </div>

      {view === "Income" ? <MoneyList title="Income" items={income} setItems={setIncome} country={country} what="Rent received" /> : null}
      {view === "Expenses" ? <MoneyList title="Expenses" items={expenses} setItems={setExpenses} country={country} what="Insurance" /> : null}
      {view === "Home loan" ? (
        <Card title="Home loan">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Lender", "e.g. Commonwealth Bank"],
              ["Loan amount", "e.g. 600,000"],
              ["Interest rate (%)", "e.g. 6.1"],
            ].map(([l, ph]) => (
              <label key={l} className="block">
                <span className={labelCls}>{l}</span>
                <input className={input} placeholder={ph} />
              </label>
            ))}
          </div>
          <p className="mt-3 text-sm text-body">Demo: loan details are not saved yet.</p>
        </Card>
      ) : null}
      {view === "Profit" ? (
        <Card title={`Profit for FY ${year}`}>
          <p className="text-[15px] text-body">
            Income {formatMoney(inTotal, country)} minus expenses {formatMoney(outTotal, country)} is{" "}
            <strong className="text-ink">{formatMoney(inTotal - outTotal, country)}</strong>.
          </p>
          {!income.length && !expenses.length ? <p className="mt-2 text-sm text-body">Add income and expenses to see your profit.</p> : null}
        </Card>
      ) : null}
      {view === "Reports" ? (
        <Card title="Reports">
          <ul className="divide-y divide-line">
            {["Tax summary for your accountant", "Income and expenses statement", "Depreciation schedule"].map((r) => (
              <li key={r} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex items-center gap-2.5 text-[15px]">
                  <FileText aria-hidden="true" className="size-4 text-gold-text" /> {r}
                </span>
                <Chip>Demo</Chip>
              </li>
            ))}
          </ul>
          {s.accountant.invited ? <p className="mt-3 text-sm text-body">{tidy(s.accountant.name)} can see these reports (view only).</p> : null}
        </Card>
      ) : null}
    </div>
  );
}

function MoneyList({ title, items, setItems, country, what }: { title: string; items: Money[]; setItems: (f: (x: Money[]) => Money[]) => void; country: Country; what: string }) {
  const [form, setForm] = useState({ what: "", amount: "", date: "" });
  const add = () => {
    const amount = parseFloat(form.amount.replace(/[^\d.]/g, ""));
    if (!form.what.trim() || !amount) return;
    setItems((x) => [{ id: uid(), what: form.what.trim(), amount, date: form.date }, ...x]);
    setForm({ what: "", amount: "", date: "" });
  };
  return (
    <Card title={title}>
      <form
        className="grid gap-3 sm:grid-cols-[1fr_160px_170px_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="block">
          <span className={labelCls}>What</span>
          <input className={input} value={form.what} placeholder={`e.g. ${what}`} onChange={(e) => setForm({ ...form, what: e.target.value })} />
        </label>
        <label className="block">
          <span className={labelCls}>Amount</span>
          <input className={input} inputMode="decimal" value={form.amount} placeholder="0" onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </label>
        <label className="block">
          <span className={labelCls}>Date</span>
          <input type="date" className={input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </label>
        <button type="submit" className={btnGold("md")}>
          <Plus aria-hidden="true" className="size-4" /> Add {title.toLowerCase()}
        </button>
      </form>
      {items.length ? (
        <ul className="mt-4 divide-y divide-line">
          {items.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
              <span>
                {m.what}
                {m.date ? <span className="text-sm text-body"> · {formatDate(m.date)}</span> : null}
              </span>
              <span className="flex items-center gap-3">
                <span className="font-semibold tabular-nums">{formatMoney(m.amount, country)}</span>
                <button type="button" className="text-sm text-muted hover:text-ink" onClick={() => setItems((x) => x.filter((y) => y.id !== m.id))}>
                  Remove<span className="sr-only"> {m.what}</span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[15px] text-body">Nothing added for this year yet. Connected accounting apps fill this in for you.</p>
      )}
      <p className="mt-3 text-sm text-muted">Demo: kept until you leave this page.</p>
    </Card>
  );
}

/* ---------- Tenants ---------- */

type Tenant = { id: string; name: string; email: string; rent: string; ends: string };

function Tenants({ p }: TabProps) {
  const country = p.country;
  const [view, setView] = useState<"Current" | "Lease history">("Current");
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", rent: "", ends: "" });
  const t = tenants[0];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat k="Status" v={t ? "Leased" : "Vacant"} />
        <Stat k="Weekly rent" v={t?.rent ? formatMoney(parseFloat(t.rent) || 0, country) : "None"} />
        <Stat k="Lease ends" v={t?.ends ? formatDate(t.ends) : "None"} note={t?.ends ? `${Math.max(0, daysUntil(t.ends))} days left` : undefined} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Tenant view" value={view} options={["Current", "Lease history"] as const} onChange={setView} />
        <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
          <UserPlus aria-hidden="true" className="size-4" /> Add tenant
        </button>
      </div>
      {adding ? (
        <Card title="New tenant">
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.name.trim()) return;
              setTenants((x) => [{ id: uid(), ...form }, ...x]);
              setForm({ name: "", email: "", rent: "", ends: "" });
              setAdding(false);
            }}
          >
            {(
              [
                ["name", "Full name", "text"],
                ["email", "Email", "email"],
                ["rent", "Weekly rent", "text"],
                ["ends", "Lease ends", "date"],
              ] as const
            ).map(([k, l, type]) => (
              <label key={k} className="block">
                <span className={labelCls}>{l}</span>
                <input type={type} className={input} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className={btnOutline("md")}>Save tenant</button>
              <button type="button" className="px-3 text-sm text-muted hover:text-ink" onClick={() => setAdding(false)}>Cancel</button>
            </div>
          </form>
        </Card>
      ) : null}
      <Card title={view}>
        {view === "Current" && tenants.length ? (
          <ul className="divide-y divide-line">
            {tenants.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span>
                  <span className="block text-[15px] font-semibold">{x.name}</span>
                  <span className="text-sm text-body">{[x.email, x.rent && `${formatMoney(parseFloat(x.rent) || 0, country)} a week`].filter(Boolean).join(" · ")}</span>
                </span>
                {x.ends ? <Chip tone="gold">Lease ends {formatDate(x.ends)}</Chip> : null}
              </li>
            ))}
          </ul>
        ) : (
          <Empty text={view === "Current" ? "No tenant yet. Add one to track rent and the lease end date." : "Past leases will show here."} />
        )}
      </Card>
    </div>
  );
}

/* ---------- Maintenance ---------- */

function RepairForm({ initial, save, gold, onSave, onCancel }: { initial: { title: string; notes: string }; save: string; gold?: boolean; onSave: (v: { title: string; notes: string }) => void; onCancel: () => void }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  return (
    <form
      className="grid gap-3 rounded-[var(--radius)] border border-line bg-white p-4 sm:grid-cols-2"
      aria-label={save}
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.title.trim()) return setError("Say what needs fixing.");
        onSave({ title: form.title.trim(), notes: form.notes.trim() });
      }}
    >
      <TextField label="What needs fixing" value={form.title} placeholder="e.g. Leaking bathroom tap" error={error} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <TextField label="Notes" optional value={form.notes} placeholder="e.g. Plumber booked for Monday" onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      <FormButtons save={save} gold={gold} onCancel={onCancel} />
    </form>
  );
}

function Maintenance({ s, p, pid }: TabProps) {
  const issues = ofProperty(s.issues, pid);
  const [view, setView] = useState<"Current" | "Previous">("Current");
  // Fixed repairs are a demo list: kept until you leave this page.
  const [fixed, setFixed] = useState<IssueItem[]>([]);
  const [adding, setAdding] = useState(false);
  const row = useRowState();

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat k="Open repairs" v={String(issues.length)} />
        <Stat k="Fixed" v={String(fixed.length)} />
        <Stat k="Spent this year" v={formatMoney(0, p.country)} note="Add costs in Financials" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Repairs view" value={view} options={["Current", "Previous"] as const} onChange={setView} />
        {!adding ? (
          <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
            <Wrench aria-hidden="true" className="size-4" /> Log a repair
          </button>
        ) : null}
      </div>
      {adding ? (
        <RepairForm
          initial={{ title: "", notes: "" }}
          save="Save repair"
          gold
          onCancel={() => setAdding(false)}
          onSave={(v) => {
            update((st) => ({ issues: [...st.issues, { id: uid(), ...v, propertyId: pid }] }));
            setAdding(false);
            setView("Current");
          }}
        />
      ) : null}
      <Card title={view === "Current" ? "Open repairs" : "Fixed repairs"}>
        {view === "Current" ? (
          issues.length ? (
            <ul className="divide-y divide-line">
              {issues.map((i) => (
                <li key={i.id} className="py-2.5">
                  {row.editing === i.id ? (
                    <RepairForm
                      initial={{ title: i.title, notes: i.notes }}
                      save="Save changes"
                      onCancel={() => row.edit(null)}
                      onSave={(v) => {
                        update((st) => ({ issues: st.issues.map((x) => (x.id === i.id ? { ...x, ...v } : x)) }));
                        row.edit(null);
                      }}
                    />
                  ) : row.deleting === i.id ? (
                    <ConfirmDelete
                      what="repair"
                      onNo={() => row.del(null)}
                      onYes={() => {
                        update((st) => ({ issues: st.issues.filter((x) => x.id !== i.id) }));
                        row.del(null);
                      }}
                    />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold">{i.title}</span>
                        {i.notes ? <span className="text-sm text-body">{i.notes}</span> : null}
                      </span>
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          className={btnOutline("sm")}
                          onClick={() => {
                            setFixed((f) => [i, ...f]);
                            update((st) => ({ issues: st.issues.filter((x) => x.id !== i.id) }));
                          }}
                        >
                          <Check aria-hidden="true" className="size-4" /> Mark fixed<span className="sr-only">: {i.title}</span>
                        </button>
                        <RowActions name={i.title} onEdit={() => row.edit(i.id)} onDelete={() => row.del(i.id)} />
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No open repairs. Log one when something needs fixing." />
          )
        ) : fixed.length ? (
          <ul className="divide-y divide-line">
            {fixed.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-[15px]">{f.title}</span>
                <button
                  type="button"
                  className="flex items-center gap-1 text-sm text-muted hover:text-ink"
                  onClick={() => {
                    setFixed((x) => x.filter((y) => y.id !== f.id));
                    update((st) => ({ issues: [...st.issues, { ...f, propertyId: pid }] }));
                  }}
                >
                  <Undo2 aria-hidden="true" className="size-4" /> Reopen<span className="sr-only"> {f.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty text="Fixed repairs will show here." />
        )}
      </Card>
    </div>
  );
}

/* ---------- Compliance ---------- */

type CheckForm = Pick<ComplianceItem, "title" | "kind" | "checked" | "renews">;

function CheckFormFields({ initial, save, gold, onSave, onCancel }: { initial: CheckForm; save: string; gold?: boolean; onSave: (v: CheckForm) => void; onCancel: () => void }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  return (
    <form
      className="grid gap-3 rounded-[var(--radius)] border border-line bg-white p-4 sm:grid-cols-2"
      aria-label={save}
      onSubmit={(e) => {
        e.preventDefault();
        if (form.checked && form.renews && form.renews < form.checked) return setError("The renewal date is before the check date.");
        onSave({ ...form, title: form.title.trim() || form.kind });
      }}
    >
      <SelectField label="Type of check" value={form.kind} options={complianceKinds} onChange={(v) => setForm({ ...form, kind: v })} />
      <TextField label="Name" optional value={form.title} placeholder={form.kind} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <TextField label="Last checked" optional type="date" value={form.checked} onChange={(e) => setForm({ ...form, checked: e.target.value })} />
      <TextField label="Renews" optional type="date" value={form.renews} error={error} onChange={(e) => setForm({ ...form, renews: e.target.value })} />
      <FormButtons save={save} gold={gold} onCancel={onCancel} />
    </form>
  );
}

const RENEW_FILTERS = ["Any time", "Overdue", "Next 30 days", "Next 90 days"] as const;
type RenewFilter = (typeof RENEW_FILTERS)[number];

/** Days until renewal, or null when the check has no renewal date. */
const renewDays = (c: ComplianceItem) => (c.renews ? daysUntil(c.renews) : null);

function RenewChip({ c }: { c: ComplianceItem }) {
  const d = renewDays(c);
  if (d === null) return <Chip>No renewal date</Chip>;
  if (d < 0) return <Chip tone="danger">Overdue</Chip>;
  if (d <= 30) return <Chip tone="gold">{d === 0 ? "Renews today" : `Renews in ${d} ${d === 1 ? "day" : "days"}`}</Chip>;
  return <Chip>Renews {formatDate(c.renews)}</Chip>;
}

/** Low / medium / high, from the soonest renewals. Theme colours only (no green). */
function RiskStrip({ list }: { list: ComplianceItem[] }) {
  const overdue = list.filter((c) => (renewDays(c) ?? 1) < 0).length;
  const soon = list.filter((c) => {
    const d = renewDays(c);
    return d !== null && d >= 0 && d <= 30;
  }).length;
  const checks = (n: number) => (n === 1 ? "1 check" : `${n} checks`);
  const [chip, text] =
    overdue > 0
      ? [<Chip key="h" tone="danger">High risk · {overdue}</Chip>, `${checks(overdue)} ${overdue === 1 ? "is" : "are"} overdue. Book ${overdue === 1 ? "it" : "them"} as soon as you can.`]
      : soon > 0
        ? [<Chip key="m" tone="gold">Medium risk · {soon}</Chip>, `${checks(soon)} ${soon === 1 ? "renews" : "renew"} in the next 30 days.`]
        : [<Chip key="l">Low risk · 0</Chip>, "Up to date. Nothing renews in the next 30 days."];
  return (
    <div role="status" className={cn(panel, "flex flex-wrap items-center gap-3 px-4 py-3")}>
      {chip}
      <span className="text-[15px] text-body">{text}</span>
    </div>
  );
}

/** "Add task" for one check: makes a renewal task straight away, and only once. */
function AddTaskButton({ s, pid, c }: { s: AppState; pid: string; c: ComplianceItem }) {
  const title = `Renew ${c.title}`;
  const exists = s.tasks.some((t) => t.title === title && t.propertyId === pid && !t.done);
  if (exists)
    return (
      <span className="inline-flex h-9 items-center gap-1.5 text-sm text-body">
        <Check aria-hidden="true" className="size-4 text-gold-text" /> Task added ·
        <Link href="/tasks" className={cn("rounded-sm text-gold-text underline-offset-4 hover:underline", focusRing)}>
          View tasks
        </Link>
      </span>
    );
  const d = renewDays(c);
  return (
    <button
      type="button"
      className={btnOutline("sm")}
      aria-label={`Add a task to renew ${c.title}`}
      onClick={() =>
        update((st) => ({
          tasks: [...st.tasks, { id: uid(), title, category: "Compliance", due: c.renews || "", priority: d !== null && d < 0 ? "High" : "Medium", propertyId: pid, done: false }],
        }))
      }
    >
      <ListPlus aria-hidden="true" className="size-4" /> Add task
    </button>
  );
}

function CheckActions({ s, pid, c, onEdit, onDelete }: { s: AppState; pid: string; c: ComplianceItem; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <AddTaskButton s={s} pid={pid} c={c} />
      <button type="button" className={textBtn} onClick={onEdit} aria-label={`Edit ${c.title}`}>
        Edit
      </button>
      <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={onDelete} aria-label={`Delete ${c.title}`}>
        Delete
      </button>
    </div>
  );
}

function Compliance({ s, p, pid }: TabProps) {
  const list = ofProperty(s.compliance, pid);
  const sorted = [...list].sort((a, b) => (a.renews || "9").localeCompare(b.renews || "9"));
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [when, setWhen] = useState<RenewFilter>("Any time");
  const row = useRowState();

  const q = query.trim().toLowerCase();
  const shown = sorted.filter((c) => {
    if (q && !`${c.title} ${c.kind}`.toLowerCase().includes(q)) return false;
    if (when === "Any time") return true;
    const d = renewDays(c);
    if (d === null) return false;
    if (when === "Overdue") return d < 0;
    return d >= 0 && d <= (when === "Next 30 days" ? 30 : 90);
  });
  const clear = () => {
    setQuery("");
    setWhen("Any time");
  };
  const askAi = `/assistant?ask=${encodeURIComponent(`Which safety checks need attention at ${tidy(p.street)}?`)}`;

  // The page's one gold button; hidden while the add form (whose save is gold) is open.
  const addBtn = (
    <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
      <Plus aria-hidden="true" className="size-4" /> Add a check
    </button>
  );
  const addForm = adding ? (
    <CheckFormFields
      initial={{ kind: complianceKinds[0], title: "", checked: "", renews: "" }}
      save="Save check"
      gold
      onCancel={() => setAdding(false)}
      onSave={(v) => {
        update((st) => ({ compliance: [...st.compliance, { id: uid(), ...v, propertyId: pid }] }));
        setAdding(false);
      }}
    />
  ) : null;

  if (!list.length)
    return (
      <div className="space-y-5">
        {addForm ?? (
          <div className={cn(panel, "flex flex-col items-start gap-3 p-5")}>
            <ShieldCheck aria-hidden="true" className="size-6 text-gold-text" />
            <p className="text-[15px] text-body">No safety checks yet. Add smoke alarm, gas or electrical checks and we will remind you before they renew.</p>
            {addBtn}
          </div>
        )}
      </div>
    );

  const editForm = (c: ComplianceItem) => (
    <CheckFormFields
      initial={{ kind: c.kind, title: c.title, checked: c.checked, renews: c.renews }}
      save="Save changes"
      onCancel={() => row.edit(null)}
      onSave={(v) => {
        update((st) => ({ compliance: st.compliance.map((x) => (x.id === c.id ? { ...x, ...v } : x)) }));
        row.edit(null);
      }}
    />
  );
  const confirm = (c: ComplianceItem) => (
    <ConfirmDelete
      what="check"
      onNo={() => row.del(null)}
      onYes={() => {
        update((st) => ({ compliance: st.compliance.filter((x) => x.id !== c.id) }));
        row.del(null);
      }}
    />
  );
  const kindLine = (c: ComplianceItem) => (c.kind !== c.title ? c.kind : null);
  const checkedLine = (c: ComplianceItem) => (c.checked ? `Checked ${formatDate(c.checked)}` : "Not checked yet");
  const actions = (c: ComplianceItem) => <CheckActions s={s} pid={pid} c={c} onEdit={() => row.edit(c.id)} onDelete={() => row.del(c.id)} />;
  const viewBtn = (v: "grid" | "list", label: string, Icon: typeof LayoutGrid) => (
    <button type="button" aria-pressed={view === v} aria-label={label} title={label} onClick={() => setView(v)} className={cn(iconBtn, view === v && "bg-peach text-ink hover:bg-peach")}>
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );

  return (
    <div className="space-y-4">
      <RiskStrip list={list} />

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search safety checks</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" className={cn(input, "pl-10")} placeholder="Search by name or type" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div role="group" aria-label="Layout" className="inline-flex gap-1 rounded-[var(--radius)] border border-line bg-white p-1">
          {viewBtn("grid", "Show as cards", LayoutGrid)}
          {viewBtn("list", "Show as list", List)}
        </div>
        <div className="w-full sm:w-44">
          <Dropdown label="Renews" hideLabel value={when} options={RENEW_FILTERS} onChange={(v) => setWhen(v as RenewFilter)} />
        </div>
        <Link href={askAi} className={btnOutline("md")}>
          <Sparkles aria-hidden="true" className="size-4" /> Do with AI
        </Link>
        {!adding ? addBtn : null}
      </div>

      {addForm}

      {!shown.length ? (
        <div className={cn(panel, "flex flex-wrap items-center justify-between gap-3 px-5 py-4")}>
          <p className="text-[15px] text-body">No checks match.</p>
          <button type="button" className={btnOutline("sm")} onClick={clear}>
            Clear filters
          </button>
        </div>
      ) : view === "grid" ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => (
            <li key={c.id} className={cn(row.editing === c.id && "sm:col-span-full")}>
              {row.editing === c.id ? (
                editForm(c)
              ) : (
                <div className={cn(panel, "flex h-full flex-col gap-3 p-4")}>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold-text" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-ink">{c.title}</p>
                      {kindLine(c) ? <p className="text-sm text-body">{kindLine(c)}</p> : null}
                      <p className="text-sm text-body">{checkedLine(c)}</p>
                    </div>
                  </div>
                  <div>
                    <RenewChip c={c} />
                  </div>
                  <div className="mt-auto">{row.deleting === c.id ? confirm(c) : actions(c)}</div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <ul className={cn(panel, "divide-y divide-line")}>
          {shown.map((c) => (
            <li key={c.id} className="px-4 py-3">
              {row.editing === c.id ? (
                editForm(c)
              ) : row.deleting === c.id ? (
                confirm(c)
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-ink">{c.title}</p>
                    <p className="text-sm text-body">{[kindLine(c), checkedLine(c)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RenewChip c={c} />
                    {actions(c)}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Documents ---------- */

const DOC_TABS = ["Legal", "Insurance", "Rates", "Registrations", "Invoices", "Other"] as const;
type DocTab = (typeof DOC_TABS)[number];
const docTab = (kind: string): DocTab =>
  kind === "Lease" || kind === "Strata" ? "Legal" : kind === "Insurance" ? "Insurance" : kind === "Rates notice" ? "Rates" : kind === "Receipt or invoice" ? "Invoices" : "Other";

function DocUpload({ onDone, onCancel }: { onDone: (files: File[], kind: string) => void; onCancel: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [kind, setKind] = useState(documentKinds[0]);
  const [error, setError] = useState("");
  return (
    <form
      className="grid gap-3 rounded-[var(--radius)] border border-line bg-white p-4 sm:grid-cols-2"
      aria-label="Upload a document"
      onSubmit={(e) => {
        e.preventDefault();
        if (!files.length) return setError("Choose a file first.");
        onDone(files, kind);
      }}
    >
      <div>
        <label htmlFor="doc-file" className={labelCls}>
          File
        </label>
        <input
          id="doc-file"
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "doc-file-err" : undefined}
          className="block w-full text-[15px] text-body file:mr-3 file:h-11 file:cursor-pointer file:rounded-[var(--radius)] file:border file:border-line file:bg-white file:px-4 file:text-[15px] file:font-semibold file:text-ink hover:file:border-rule"
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            setFiles(list);
            setError("");
            if (list[0]) setKind(guessKind(list[0].name));
          }}
        />
        {error ? (
          <p id="doc-file-err" className="mt-1 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <SelectField label="Type" value={kind} options={documentKinds} onChange={setKind} />
      <p className="text-sm text-muted sm:col-span-2">Demo: the file name and size are saved, not the file.</p>
      <FormButtons save={files.length > 1 ? `Save ${files.length} files` : "Save document"} gold onCancel={onCancel} />
    </form>
  );
}

function Documents({ s, pid }: TabProps) {
  const docs = ofProperty(s.documents, pid);
  // Staging opened on "Legal" even when the only file was under "Other". Open on the first tab with files.
  const first = DOC_TABS.find((t) => docs.some((d) => docTab(d.kind) === t)) ?? "Legal";
  const [view, setView] = useState<DocTab>(first);
  const [adding, setAdding] = useState(false);
  const row = useRowState();
  const list = docs.filter((d) => docTab(d.kind) === view);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Document type" className="inline-flex flex-wrap gap-1 rounded-[var(--radius)] border border-line bg-white p-1">
          {DOC_TABS.map((t) => {
            const n = docs.filter((d) => docTab(d.kind) === t).length;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={view === t}
                onClick={() => setView(t)}
                className={cn("h-9 rounded-[var(--radius)] px-3.5 text-sm transition-colors", focusRing, view === t ? "bg-peach font-semibold text-ink" : "text-body hover:text-ink")}
              >
                {t}
                {n ? <span className="ml-1.5 text-gold-text">{n}</span> : null}
              </button>
            );
          })}
        </div>
        {!adding ? (
          <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
            <Upload aria-hidden="true" className="size-4" /> Upload
          </button>
        ) : null}
      </div>
      {adding ? (
        <DocUpload
          onCancel={() => setAdding(false)}
          onDone={(files, kind) => {
            update((st) => ({ documents: [...st.documents, ...files.map((f) => ({ id: uid(), name: f.name, size: f.size, kind, propertyId: pid }))] }));
            setAdding(false);
            setView(docTab(kind)); // show the tab the upload landed in
          }}
        />
      ) : null}
      <Card title={`${view} documents`}>
        {list.length ? (
          <ul className="divide-y divide-line">
            {list.map((d) => (
              <li key={d.id} className="py-2.5">
                {row.deleting === d.id ? (
                  <ConfirmDelete
                    what="document"
                    onNo={() => row.del(null)}
                    onYes={() => {
                      update((st) => ({ documents: st.documents.filter((x) => x.id !== d.id) }));
                      row.del(null);
                    }}
                  />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FileText aria-hidden="true" className="size-4 shrink-0 text-gold-text" />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">{d.name}</span>
                        <span className="text-sm text-muted">{Math.max(1, Math.round(d.size / 1024))} KB</span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <div className="w-44">
                        <Dropdown
                          label={`Type of ${d.name}`}
                          hideLabel
                          compact
                          value={documentKinds.includes(d.kind) ? d.kind : "Other"}
                          options={documentKinds}
                          onChange={(kind) => {
                            update((st) => ({ documents: st.documents.map((x) => (x.id === d.id ? { ...x, kind } : x)) }));
                            setView(docTab(kind));
                          }}
                        />
                      </div>
                      <RowActions name={d.name} onDelete={() => row.del(d.id)} />
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty text={`No ${view.toLowerCase()} documents yet.`} />
        )}
      </Card>
    </div>
  );
}

/* ---------- Gallery ---------- */

function Gallery({ s, pid }: TabProps) {
  const [album, setAlbum] = useState<"All photos" | "Annual" | "Maintenance">("All photos");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const all = ofProperty(s.photos, pid);
  const photos = album === "All photos" ? all : [];

  async function addPhotos(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const added: PhotoItem[] = [];
    for (const f of files) added.push({ id: uid(), name: f.name, src: await shrinkImage(f), propertyId: pid });
    update((st) => ({ photos: [...st.photos, ...added] }));
    setBusy(false);
    setAlbum("All photos");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Album" value={album} options={["All photos", "Annual", "Maintenance"] as const} onChange={setAlbum} />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose photos"
          onChange={(e) => {
            void addPhotos(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <button type="button" className={btnGold("md")} disabled={busy} onClick={() => fileRef.current?.click()}>
          <ImageIcon aria-hidden="true" className="size-4" /> {busy ? "Adding photos..." : "Add photos"}
        </button>
      </div>
      {photos.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((ph) => (
            <li key={ph.id}>
              {ph.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ph.src} alt={ph.name} className="aspect-[4/3] w-full rounded-[var(--radius)] object-cover" />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center rounded-[var(--radius)] bg-card">
                  <ImageIcon aria-hidden="true" className="size-8 text-rule" />
                </div>
              )}
              {deleting === ph.id ? (
                <div className="mt-1">
                  <ConfirmDelete
                    what="photo"
                    onNo={() => setDeleting(null)}
                    onYes={() => {
                      update((st) => ({ photos: st.photos.filter((x) => x.id !== ph.id) }));
                      setDeleting(null);
                    }}
                  />
                </div>
              ) : (
                <div className="mt-1 flex items-center justify-between gap-1">
                  <p className="min-w-0 truncate text-sm text-body">{ph.name}</p>
                  <RowActions name={ph.name} onDelete={() => setDeleting(ph.id)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className={cn(panel, "p-8 text-center")}>
          <ImageIcon aria-hidden="true" className="mx-auto size-8 text-rule" />
          <p className="mt-2 text-[15px] text-body">{album === "All photos" ? "No photos yet. Photos help with insurance claims and bond disputes." : `No photos in ${album} yet.`}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Team ---------- */

type Member = { id: string; name: string; email: string; role: string };

function Team({ s }: TabProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [form, setForm] = useState({ name: "", email: "", role: "Property manager" });
  return (
    <div className="space-y-5">
      <Card title="People with access">
        <ul className="divide-y divide-line">
          <li className="flex items-center justify-between gap-3 py-2.5">
            <span>
              <span className="block text-[15px] font-semibold">{s.profile.name ? tidy(s.profile.name) : "You"}</span>
              <span className="text-sm text-body">Owner · full access</span>
            </span>
            <Chip tone="ink">You</Chip>
          </li>
          {s.accountant.invited ? (
            <li className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block text-[15px] font-semibold">{tidy(s.accountant.name)}</span>
                <span className="text-sm text-body">Accountant · view only · {s.accountant.email}</span>
              </span>
              <Chip tone="gold">Invite sent</Chip>
            </li>
          ) : null}
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block text-[15px] font-semibold">{m.name}</span>
                <span className="text-sm text-body">
                  {m.role} · {m.email}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <Chip tone="gold">Invite sent</Chip>
                <button type="button" className="text-sm text-muted hover:text-ink" onClick={() => setMembers((x) => x.filter((y) => y.id !== m.id))}>
                  Remove<span className="sr-only"> {m.name}</span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Invite someone">
        <form
          className="grid gap-3 sm:grid-cols-[1fr_1fr_200px_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim() || !form.email.includes("@")) return;
            setMembers((x) => [...x, { id: uid(), ...form }]);
            setForm({ ...form, name: "", email: "" });
          }}
        >
          <label className="block">
            <span className={labelCls}>Name</span>
            <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="block">
            <span className={labelCls}>Email</span>
            <input type="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <Dropdown label="Role" value={form.role} onChange={(role) => setForm({ ...form, role })} options={["Property manager", "Agent", "Co-owner", "Tradesperson"]} />
          <button type="submit" className={btnGold("md")}>
            Send invite
          </button>
        </form>
        <p className="mt-3 text-sm text-muted">Demo: no email is sent.</p>
      </Card>
    </div>
  );
}

/* ---------- Insights ---------- */

function Insights({ s, p }: TabProps) {
  const suburb = tidy(p.suburb);
  const r = sampleReport(suburb, p.country);
  const f = personalFigures({ ...s, property: p }, r.stats[0].value, r.stats[1].value);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-[var(--radius)] bg-ink px-5 py-5 text-white">
          <p className="text-sm font-semibold text-gold">Estimated value</p>
          <p className="mt-1 text-4xl font-bold tabular-nums">{formatMoney(f.estimate, f.country)}</p>
          <p className="mt-1 text-[15px] text-white/85">
            Likely between {formatMoney(f.low, f.country)} and {formatMoney(f.high, f.country)}
          </p>
          <p className="mt-3 text-sm text-white/80">Based on recent sales near you and homes like yours. Demo figures.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {r.stats.map((st) => (
            <Stat key={st.label} k={st.label} v={st.value} note={st.change} />
          ))}
        </div>
      </div>
      <Card title={`What's happening in ${suburb}`}>
        <ul className="divide-y divide-line">
          {r.insights.slice(0, 4).map((i) => (
            <li key={i.title} className="py-3">
              <p className="text-[15px] font-semibold text-ink">{i.title}</p>
              <p className="mt-0.5 text-[15px] text-body">{i.text}</p>
              <p className="mt-1 text-sm text-muted">Source: {i.source.name}</p>
            </li>
          ))}
        </ul>
        <Link href="/report" className={cn(btnGold("md"), "mt-4")}>
          Open your full AI report <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
        </Link>
      </Card>
    </div>
  );
}

/* ---------- Area intelligence ---------- */

/*
 * Area intelligence (owner, 19 Dec 2026). Three simple parts:
 *   1. Settings: automatic reports on/off, how often, which topics. Saved straight away as the default for every property.
 *   2. The report: built in place the first time (and whenever "Make a new report" is pressed), shown instantly after that.
 *   3. Past reports: every report made is kept and can be opened again.
 */
const AREA_STEPS = ["Reading recent sales nearby", "Checking rents and vacancies", "Scanning planning and council news", "Writing your summary"];
const todayIso = () => new Date().toISOString().slice(0, 10);

function Area({ s, p, pid }: TabProps) {
  const suburb = tidy(p.suburb);
  const history = (s.areaHistory ?? []).filter((r) => r.propertyId === pid);
  // Reports made before the history existed: show them as the first report.
  const legacy = s.areaReports?.[pid];
  const made = history.length ? history : legacy ? [{ id: "first", propertyId: pid, date: legacy, topics: s.intelligence.topics, auto: true }] : [];
  // Demo: two earlier monthly reports, so there is always something to look back at.
  const monthsBefore = (iso: string, n: number) => {
    const d = new Date(iso);
    d.setMonth(d.getMonth() - n);
    return d.toISOString().slice(0, 10);
  };
  const oldest = made[made.length - 1]?.date;
  const reports = oldest
    ? [...made, ...[1, 2].map((n) => ({ id: `demo-${n}`, propertyId: pid, date: monthsBefore(oldest, n), topics: made[made.length - 1].topics, auto: true }))]
    : [];
  const [building, setBuilding] = useState(!reports.length);
  const [step, setStep] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const shown = reports.find((r) => r.id === openId) ?? reports[0];

  useEffect(() => {
    if (!building) return;
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const each = quick ? 250 : 900;
    const timers = AREA_STEPS.map((_, i) => window.setTimeout(() => setStep(i + 1), each * (i + 1)));
    const done = window.setTimeout(() => {
      const rep = { id: uid(), propertyId: pid, date: todayIso(), topics: getState().intelligence.topics, auto: false };
      update((st) => ({
        areaHistory: [rep, ...(st.areaHistory ?? [])],
        areaReports: { ...(st.areaReports ?? {}), [pid]: st.areaReports?.[pid] ?? rep.date },
      }));
      setOpenId(rep.id);
      setBuilding(false);
      setStep(0);
    }, each * AREA_STEPS.length + 400);
    return () => [...timers, done].forEach((x) => window.clearTimeout(x));
  }, [building, pid]);

  const setIntel = (change: Partial<AppState["intelligence"]>) => {
    update((st) => ({ intelligence: { ...st.intelligence, ...change } }));
    setSaved(true);
  };
  const toggleTopic = (id: string) => {
    const has = s.intelligence.topics.includes(id);
    if (has && s.intelligence.topics.length === 1) return; // keep at least one topic
    setIntel({ topics: has ? s.intelligence.topics.filter((x) => x !== id) : [...s.intelligence.topics, id] });
  };

  const settings = (
    <section aria-labelledby="area-settings-h" className={cn(panel, "p-5")}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="area-settings-h" className="text-lg font-medium">Settings</h3>
        {saved ? <span className="text-sm text-body" aria-live="polite">Saved</span> : null}
      </div>
      <div className="mt-4 space-y-5">
        <Switch checked={s.intelligence.on} onChange={(on) => setIntel({ on })} label="Automatic reports" />
        {s.intelligence.on ? (
          <Segmented label="How often" value={s.intelligence.frequency} options={frequencies.map((f) => f.id)} onChange={(frequency) => setIntel({ frequency })} />
        ) : null}
        <div>
          <p className={labelCls}>Topics</p>
          <div className="flex flex-wrap gap-2">
            {topics.map((tp) => {
              const on = s.intelligence.topics.includes(tp.id);
              return (
                <button
                  key={tp.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleTopic(tp.id)}
                  className={cn("flex h-9 items-center gap-1.5 rounded-[var(--radius)] border px-3.5 text-sm transition-colors", focusRing, on ? "border-transparent bg-peach text-ink" : "border-line bg-white text-body hover:border-rule")}
                >
                  {on ? <Check aria-hidden="true" className="size-3.5 text-gold-text" /> : null}
                  {tp.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );

  if (building) {
    return (
      <section aria-live="polite" className={cn(panel, "max-w-xl overflow-hidden")}>
        <div className="bg-ink px-6 py-6 text-white">
          <h3 className="text-2xl font-medium text-white">{suburb}</h3>
          <p className="mt-1 text-[15px] text-white/85">Making your report…</p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
            <div className="h-full rounded-full bg-gold transition-[width] duration-700 ease-[var(--ease-smooth)]" style={{ width: `${(step / AREA_STEPS.length) * 100}%` }} />
          </div>
        </div>
        <ol className="divide-y divide-line px-6">
          {AREA_STEPS.map((label, i) => {
            const state = i < step ? "done" : i === step ? "now" : "next";
            return (
              <li key={label} className="flex items-center gap-3 py-3">
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", state === "done" ? "bg-peach text-gold-text" : state === "now" ? "border-2 border-gold" : "border-2 border-line")}>
                  {state === "done" ? <Check aria-hidden="true" className="size-3.5" strokeWidth={3} /> : null}
                </span>
                <span className={cn("text-[15px]", state === "next" ? "text-muted" : "text-ink")}>{label}</span>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const r = sampleReport(suburb, p.country);
  const covered = shown?.topics.length ? shown.topics : r.insights.map((x) => x.topic);
  const insights = r.insights.filter((x) => covered.includes(x.topic));

  return (
    <div className="ps-step-in grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-5">
        {/* The one bold thing on the page: the suburb itself. */}
        <section className="flex flex-wrap items-end justify-between gap-4 rounded-[var(--radius)] bg-ink px-6 py-7 text-white sm:px-8">
          <div>
            <h3 className="text-[clamp(2rem,5vw,3rem)] font-medium leading-none text-white">{suburb}</h3>
            <p className="mt-3 text-[15px] text-white/80">Report of {formatDate(shown.date)}. Demo figures.</p>
          </div>
          <button type="button" onClick={() => setBuilding(true)} className={btnGold("md")}>
            New report
          </button>
        </section>

        <dl className="grid grid-cols-2 overflow-hidden rounded-[var(--radius)] border border-line bg-white lg:grid-cols-4">
          {r.stats.map((st, n) => (
            <div key={st.label} className={cn("p-4 sm:p-5", n % 2 === 1 && "border-l border-line", n > 1 && "border-t border-line lg:border-t-0", n === 2 && "lg:border-l")}>
              <dt className="text-sm text-body">{st.label}</dt>
              <dd className="mt-1 text-2xl font-medium tabular-nums text-ink">{st.value}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="area-know-h" className={cn(panel, "p-5 sm:p-6")}>
          <h3 id="area-know-h" className="text-lg font-medium">Worth knowing</h3>
          <ul className="mt-3 divide-y divide-line">
            {insights.map((i) => (
              <li key={i.title} className="py-3.5">
                <p className="text-[15px] font-medium text-ink">{i.title}</p>
                <p className="mt-1 max-w-[65ch] text-[15px] leading-relaxed text-body">{i.text}</p>
              </li>
            ))}
          </ul>
          <Link href="/report" className="mt-2 inline-block text-[15px] font-medium text-gold-text underline-offset-4 hover:underline">
            Read the full report
          </Link>
        </section>
      </div>

      <div className="space-y-5">
        {settings}
        {reports.length ? (
          <section aria-labelledby="area-past-h" className={cn(panel, "p-5")}>
            <h3 id="area-past-h" className="text-lg font-medium">Reports</h3>
            <ul className="-mx-2 mt-3 space-y-0.5">
              {reports.map((rep) => (
                <li key={rep.id}>
                  <button
                    type="button"
                    aria-current={rep.id === shown.id ? "true" : undefined}
                    onClick={() => {
                      setOpenId(rep.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={cn("w-full rounded-[var(--radius)] px-2 py-2 text-left text-[15px] text-ink", focusRing, rep.id === shown.id ? "bg-peach" : "hover:bg-card")}
                  >
                    {formatDate(rep.date)}
                    {rep.id === reports[0].id ? <span className="text-body"> (latest)</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { DollarSign, Download, FileText, Landmark, Pencil, Plus } from "lucide-react";
import { Dropdown, SelectField, TextField } from "@/components/app/controls";
import { formatDate, formatMoney, ofProperty, uid, update, type Loan, type Txn } from "@/lib/app-store";
import { byCategory, monthly, sum } from "@/lib/figures";
import { btnGold, btnOutline, cn, panel } from "@/lib/ui";
import { Badge, Empty, Kpi, MiniBars, SectionTitle, Tabs, card, moreLink } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { ConfirmDelete, FormButtons, RowActions, formPanel, toNumber, today, useRowState, type SectionProps } from "./shared";

const VIEWS = [
  { id: "income", label: "Income" },
  { id: "expense", label: "Expenses" },
  { id: "loan", label: "Home loan" },
  { id: "profit", label: "Profit" },
  { id: "reports", label: "Reports" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const CATEGORIES = {
  income: ["Rent", "Other income"],
  expense: ["Management", "Loan interest", "Rates", "Utilities", "Insurance", "Repairs", "Other"],
};
const RECENT = "Last 12 months";
const FIRST_ROWS = 8;

export function Financials({ s, p, pid }: SectionProps) {
  const [view, setView] = useState<View>("income");
  const [period, setPeriod] = useState(RECENT);
  const all = ofProperty(s.transactions, pid);
  const years = [...new Set([today(), ...all.map((t) => t.date)].map((d) => d.slice(0, 4)))].sort().reverse();
  const months = monthly(all, 12, period === RECENT ? undefined : Number(period));
  const list = all.filter((t) => t.date.slice(0, 7) >= months[0].key && t.date.slice(0, 7) <= months[11].key).sort((a, b) => b.date.localeCompare(a.date));
  const money = (n: number) => formatMoney(n, p.country);
  const income = sum(list, (t) => t.kind === "income");
  const expenses = sum(list, (t) => t.kind === "expense");
  const books = s.connected.some((c) => /xero|quickbooks|myob/i.test(c));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className={cn(card, "flex flex-wrap items-center justify-between gap-3")}>
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <DollarSign aria-hidden="true" className="size-4 text-gold" /> Financials
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {books ? "Your accounting app is connected." : "Bills can come in on their own. "}
            {!books ? (
              <Link href="/integrations" className={moreLink}>
                Connect accounting
              </Link>
            ) : null}
          </p>
        </div>
        <div className="w-44">
          <Dropdown label="Period" hideLabel compact value={period} onChange={(v) => setPeriod(v || RECENT)} options={[RECENT, ...years]} />
        </div>
      </div>

      <Tabs label="Financial view" value={view} options={VIEWS} onChange={setView} />

      {view === "income" || view === "expense" ? <Ledger key={view} kind={view} list={list.filter((t) => t.kind === view)} months={months.map((m) => ({ label: m.label, value: view === "income" ? m.income : m.expenses }))} money={money} pid={pid} /> : null}
      {view === "loan" ? <HomeLoan loan={ofProperty(s.loans, pid)[0]} money={money} pid={pid} /> : null}
      {view === "profit" ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <Kpi label="Income" value={money(income)} note={period} />
            <Kpi label="Expenses" value={money(expenses)} note={period} />
            <Kpi label="Profit" value={money(income - expenses)} note="Before tax" tone={income >= expenses ? "good" : "danger"} />
          </div>
          <section aria-label="Where the money goes" className={card}>
            <SectionTitle icon={DollarSign} title="Where the money goes" />
            {expenses ? (
              <ul className="mt-3 space-y-3">
                {byCategory(list.filter((t) => t.kind === "expense")).map((c) => (
                  <li key={c.label}>
                    <div className="flex justify-between text-sm">
                      <span>{c.label}</span>
                      <span className="tabular-nums">{money(c.total)}</span>
                    </div>
                    <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-paper">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${(c.total / expenses) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted">Add income and expenses to see your profit.</p>
            )}
          </section>
        </>
      ) : null}
      {view === "reports" ? <Reports list={list} period={period} street={tidy(p.street)} accountant={s.accountant.invited ? tidy(s.accountant.name) : ""} /> : null}
    </div>
  );
}

function Ledger({ kind, list, months, money, pid }: { kind: "income" | "expense"; list: Txn[]; months: { label: string; value: number }[]; money: (n: number) => string; pid: string }) {
  const [adding, setAdding] = useState(false);
  const [all, setAll] = useState(false);
  const row = useRowState();
  const total = list.reduce((n, t) => n + t.amount, 0);
  const word = kind === "income" ? "income" : "expense";
  const active = months.filter((m) => m.value).length || 1;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Kpi label={kind === "income" ? "Total income" : "Total expenses"} value={money(total)} />
        <Kpi label="Monthly average" value={money(total / active)} />
        <Kpi label="Records" value={String(list.length)} />
      </div>
      <section aria-label="By month" className={card}>
        <p className="text-xs text-muted">{kind === "income" ? "Income" : "Expenses"} by month</p>
        <div className="mt-8">
          <MiniBars className="h-32" tone={kind === "income" ? "good" : "danger"} format={money} data={months} />
        </div>
      </section>
      <section aria-label={`Recent ${word}`} className={card}>
        <SectionTitle
          icon={DollarSign}
          title={kind === "income" ? "Recent income" : "Recent expenses"}
          right={
            !adding ? (
              <button type="button" className={btnGold("sm")} onClick={() => setAdding(true)}>
                <Plus aria-hidden="true" className="size-3.5" /> Add {word}
              </button>
            ) : null
          }
        />
        {adding ? (
          <div className="mt-3">
            <TxnForm
              kind={kind}
              save={`Save ${word}`}
              onCancel={() => setAdding(false)}
              onSave={(v) => {
                update((st) => ({ transactions: [...st.transactions, { id: uid(), kind, ...v, propertyId: pid }] }));
                setAdding(false);
              }}
            />
          </div>
        ) : null}
        {list.length ? (
          <ul className="mt-2 divide-y divide-line">
            {(all ? list : list.slice(0, FIRST_ROWS)).map((t) => (
              <li key={t.id} className="py-2.5">
                {row.editing === t.id ? (
                  <TxnForm
                    kind={kind}
                    initial={t}
                    save="Save changes"
                    onCancel={() => row.edit(null)}
                    onSave={(v) => {
                      update((st) => ({ transactions: st.transactions.map((x) => (x.id === t.id ? { ...x, ...v, sample: false } : x)) }));
                      row.edit(null);
                    }}
                  />
                ) : row.deleting === t.id ? (
                  <ConfirmDelete what={word} onNo={() => row.del(null)} onYes={() => update((st) => ({ transactions: st.transactions.filter((x) => x.id !== t.id) }))} />
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{t.what}</span>
                      <span className="block text-xs text-muted">{formatDate(t.date)}</span>
                    </span>
                    <span className="max-sm:hidden">
                      <Badge>{t.category}</Badge>
                    </span>
                    <span className="text-sm font-medium tabular-nums">{money(t.amount)}</span>
                    <RowActions name={`${t.what}, ${formatDate(t.date)}`} onEdit={() => row.edit(t.id)} onDelete={() => row.del(t.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">Nothing recorded for this period.</p>
        )}
        {list.length > FIRST_ROWS ? (
          <button type="button" className={cn(moreLink, "mt-3 min-h-8")} onClick={() => setAll(!all)}>
            {all ? "Show less" : `Show all ${list.length}`}
          </button>
        ) : null}
      </section>
    </>
  );
}

type TxnValues = Pick<Txn, "what" | "category" | "amount" | "date">;

function TxnForm({ kind, initial, save, onSave, onCancel }: { kind: "income" | "expense"; initial?: TxnValues; save: string; onSave: (v: TxnValues) => void; onCancel: () => void }) {
  const [f, setF] = useState({ what: initial?.what ?? "", category: initial?.category ?? CATEGORIES[kind][0], amount: initial ? String(initial.amount) : "", date: initial?.date ?? today() });
  const [error, setError] = useState<{ what?: string; amount?: string }>({});
  return (
    <form
      className={formPanel}
      aria-label={save}
      onSubmit={(e) => {
        e.preventDefault();
        const amount = toNumber(f.amount);
        const bad = { what: f.what.trim() ? undefined : "Say what it was for.", amount: amount ? undefined : "Enter an amount." };
        if (bad.what || bad.amount) return setError(bad);
        onSave({ what: f.what.trim(), category: f.category, amount, date: f.date || today() });
      }}
    >
      <TextField label="What" value={f.what} placeholder={kind === "income" ? "e.g. Rent received" : "e.g. Plumber"} error={error.what} onChange={(e) => setF({ ...f, what: e.target.value })} />
      <SelectField label="Category" value={f.category} options={CATEGORIES[kind]} onChange={(v) => setF({ ...f, category: v || f.category })} />
      <TextField label="Amount" inputMode="decimal" value={f.amount} placeholder="0" error={error.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
      <TextField label="Date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
      <FormButtons save={save} onCancel={onCancel} />
    </form>
  );
}

function HomeLoan({ loan, money, pid }: { loan?: Loan; money: (n: number) => string; pid: string }) {
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ lender: loan?.lender ?? "", original: loan ? String(loan.original) : "", balance: loan ? String(loan.balance) : "", rate: loan ? String(loan.rate) : "", repayment: loan ? String(loan.repayment) : "" });
  const [error, setError] = useState("");

  if (editing)
    return (
      <form
        className={cn(formPanel, "lg:grid-cols-3")}
        aria-label="Home loan"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.lender.trim() || !toNumber(f.balance)) return setError("Add the lender and what you still owe.");
          const balance = toNumber(f.balance);
          const next = { id: loan?.id ?? uid(), lender: f.lender.trim(), balance, original: Math.max(balance, toNumber(f.original)), rate: toNumber(f.rate), repayment: toNumber(f.repayment), started: loan?.started ?? "", propertyId: pid };
          update((st) => ({ loans: [...st.loans.filter((x) => x.id !== next.id), next] }));
          setEditing(false);
        }}
      >
        <TextField label="Lender" value={f.lender} error={error} onChange={(e) => setF({ ...f, lender: e.target.value })} />
        <TextField label="Amount borrowed" inputMode="decimal" value={f.original} onChange={(e) => setF({ ...f, original: e.target.value })} />
        <TextField label="Still owing" inputMode="decimal" value={f.balance} onChange={(e) => setF({ ...f, balance: e.target.value })} />
        <TextField label="Interest rate (%)" inputMode="decimal" value={f.rate} onChange={(e) => setF({ ...f, rate: e.target.value })} />
        <TextField label="Monthly repayment" inputMode="decimal" value={f.repayment} onChange={(e) => setF({ ...f, repayment: e.target.value })} />
        <FormButtons save="Save loan" onCancel={() => setEditing(false)} />
      </form>
    );

  if (!loan)
    return (
      <Empty icon={Landmark} title="No home loan added" text="Add your loan to see what you owe and how much is paid off.">
        <button type="button" className={btnGold("sm")} onClick={() => setEditing(true)}>
          <Plus aria-hidden="true" className="size-3.5" /> Add home loan
        </button>
      </Empty>
    );

  const paid = loan.original ? Math.round((1 - loan.balance / loan.original) * 100) : 0;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Still owing" value={money(loan.balance)} note={`Borrowed ${money(loan.original)}`} />
        <Kpi label="Interest rate" value={`${loan.rate}%`} />
        <Kpi label="Monthly repayment" value={money(loan.repayment)} />
        <Kpi label="Interest a year" value={money((loan.balance * loan.rate) / 100)} note="At today's balance" />
      </div>
      <section aria-label="Loan progress" className={card}>
        <SectionTitle
          icon={Landmark}
          title={loan.lender}
          right={
            <button type="button" className={btnOutline("sm")} onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" className="size-3.5" /> Edit loan
            </button>
          }
        />
        <div aria-hidden="true" className="mt-4 h-2 rounded-full bg-paper">
          <div className="h-full rounded-full bg-gold" style={{ width: `${paid}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">{paid}% paid off</p>
      </section>
    </>
  );
}

/** Quotes each cell, and stops a spreadsheet from running text that starts like a formula. */
const cell = (v: string | number) => `"${(typeof v === "string" && /^[=+\-@]/.test(v) ? `'${v}` : String(v)).replaceAll('"', '""')}"`;

function saveCsv(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function Reports({ list, period, street, accountant }: { list: Txn[]; period: string; street: string; accountant: string }) {
  const reports = [
    {
      title: "Income and expenses",
      text: "Every record, one line each.",
      rows: () => [["Date", "Type", "What", "Category", "Amount"], ...list.map((t) => [t.date, t.kind, t.what, t.category, t.amount])],
    },
    {
      title: "Summary by category",
      text: "Totals your accountant can use at tax time.",
      rows: () => [
        ["Type", "Category", "Total"],
        ...(["income", "expense"] as const).flatMap((k) => byCategory(list.filter((t) => t.kind === k)).map((c) => [k, c.label, c.total])),
      ],
    },
  ];
  return (
    <section aria-label="Reports" className={cn(panel, "divide-y divide-line")}>
      {reports.map((r) => (
        <div key={r.title} className="flex flex-wrap items-center gap-3 px-5 py-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-peach text-gold-text">
            <FileText aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{r.title}</span>
            <span className="block text-xs text-muted">
              {r.text} {period}.
            </span>
          </span>
          <button type="button" className={btnOutline("sm")} disabled={!list.length} onClick={() => saveCsv(`${street} - ${r.title} - ${period}`, r.rows())}>
            <Download aria-hidden="true" className="size-3.5" /> Download<span className="sr-only"> {r.title}</span>
          </button>
        </div>
      ))}
      {accountant ? <p className="px-5 py-3 text-xs text-muted">{accountant} can see these too (view only).</p> : null}
    </section>
  );
}

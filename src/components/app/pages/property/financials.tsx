"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarRange, CircleAlert, Gauge, ChartColumn, ChartPie, ChevronDown, ChevronUp, DollarSign, Download, FileSpreadsheet, Hash, Landmark, Layers, ListChecks, Pencil, Percent, Plug, Plus, Repeat, Scale, TrendingUp, Wallet } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { formatDate, formatMoney, ofProperty, uid, update, type Budget, type Loan, type Txn } from "@/lib/app-store";
import { pickKind, readNote } from "@/lib/ai-fill";
import { saveCsv } from "@/lib/csv";
import { byCategory, monthly, sum } from "@/lib/figures";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn, panel } from "@/lib/ui";
import { AiFill, Badge, Empty, FilterBar, FilterSelect, IconTile, Kpi, MiniBars, PageHead, SearchBox, SectionTitle, SortSelect, Tabs, card, inset, moreLink } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { ConfirmDelete, FormButtons, RowActions, formPanel, toNumber, today, useRowState, type SectionProps } from "./shared";

const VIEWS = [
  { id: "income", label: "Income", icon: ArrowDownLeft },
  { id: "expense", label: "Expenses", icon: ArrowUpRight },
  { id: "budget", label: "Budget", icon: Gauge },
  { id: "loan", label: "Home loan", icon: Landmark },
  { id: "profit", label: "Profit", icon: Scale },
  { id: "reports", label: "Reports", icon: FileSpreadsheet },
] as const;
type View = (typeof VIEWS)[number]["id"];

const CATEGORIES = {
  income: ["Rent", "Short stays", "Parking and storage", "Other income"],
  expense: ["Management", "Loan interest", "Rates", "Utilities", "Insurance", "Repairs", "Other"],
};
const REPEATS = ["Weekly", "Fortnightly", "Monthly", "Quarterly", "Yearly"];
/** Words that give a category away, for "describe it". */
const WORDS: Record<"income" | "expense", Record<string, RegExp>> = {
  income: { "Short stays": /airbnb|booking|short stay|guest/i, "Parking and storage": /parking|garage|storage/i, Rent: /rent/i, "Other income": /reimburs|refund|payout|bond/i },
  expense: { Insurance: /insur/i, Rates: /rates|council|property tax|strata|levy/i, "Loan interest": /interest|loan|mortgage/i, Management: /management|agent|letting/i, Utilities: /water bill|power bill|electricity bill|gas bill|utilit|internet/i, Repairs: /repair|plumb|electrician|paint|clean|fix|roof|tap|garden/i },
};
const RECENT = "Last 12 months";
const FIRST_ROWS = 8;
const ANY_CATEGORY = "All categories";
const SORTS = ["Newest first", "Oldest first", "Largest first"] as const;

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
      <PageHead
        icon={Wallet}
        title="Financials"
        text={books ? "Your accounting app is connected." : "Bills can come in on their own."}
        right={
          !books ? (
            <Link href="/integrations" className={btnOutline("sm")}>
              <Plug aria-hidden="true" className="size-3.5" /> Connect accounting
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Financial view" value={view} options={VIEWS} onChange={setView} />
        {view === "budget" || view === "loan" ? null : <FilterSelect label="Period" icon={CalendarRange} value={period} any={RECENT} options={years} onChange={setPeriod} />}
      </div>

      {view === "income" || view === "expense" ? <Ledger key={view} kind={view} list={list.filter((t) => t.kind === view)} months={months.map((m) => ({ label: m.label, value: view === "income" ? m.income : m.expenses }))} money={money} pid={pid} /> : null}
      {view === "budget" ? <Budgets budgets={ofProperty(s.budgets, pid)} txns={all} money={money} pid={pid} /> : null}
      {view === "loan" ? <HomeLoan loan={ofProperty(s.loans, pid)[0]} money={money} pid={pid} /> : null}
      {view === "profit" ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <Kpi icon={ArrowDownLeft} label="Income" value={money(income)} note={period} />
            <Kpi icon={ArrowUpRight} label="Expenses" value={money(expenses)} note={period} />
            <Kpi feature icon={Scale} label="Profit" value={money(income - expenses)} note={income >= expenses ? "Before tax" : "You spent more than you earned"} tone={income >= expenses ? "muted" : "danger"} />
          </div>
          <Statement list={list} period={period} money={money} />
          <section aria-label="Where the money goes" className={card}>
            <SectionTitle icon={ChartPie} title="Where the money goes" />
            {expenses ? (
              <ul className="mt-4 space-y-4">
                {byCategory(list.filter((t) => t.kind === "expense")).map((c) => (
                  <li key={c.label} className="flex items-center gap-3">
                    <IconTile icon={iconOf(c.label, DollarSign)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-3 text-sm">
                        <span>{c.label}</span>
                        <span className="tabular-nums">
                          {money(c.total)} <span className="text-muted">({Math.round((c.total / expenses) * 100)}%)</span>
                        </span>
                      </div>
                      <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-sand">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${(c.total / expenses) * 100}%` }} />
                      </div>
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
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ANY_CATEGORY);
  const [sort, setSort] = useState<string>(SORTS[0]);
  const q = query.trim().toLowerCase();
  const found = list.filter((t) => (!q || `${t.what} ${t.category}`.toLowerCase().includes(q)) && (category === ANY_CATEGORY || t.category === category));
  if (sort === "Oldest first") found.reverse();
  if (sort === "Largest first") found.sort((a, b) => b.amount - a.amount);
  const filtered = !!q || category !== ANY_CATEGORY;
  const clear = () => {
    setQuery("");
    setCategory(ANY_CATEGORY);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Kpi feature icon={kind === "income" ? ArrowDownLeft : ArrowUpRight} label={kind === "income" ? "Total income" : "Total expenses"} value={money(total)} />
        <Kpi icon={TrendingUp} label="Monthly average" value={money(total / active)} />
        <Kpi icon={Hash} label="Records" value={String(list.length)} />
      </div>
      <section aria-label="By month" className={card}>
        <SectionTitle icon={ChartColumn} title={`${kind === "income" ? "Income" : "Expenses"} by month`} />
        <div className="mt-10">
          <MiniBars className="h-36" tone={kind === "income" ? "gold" : "ink"} format={money} data={months} />
        </div>
      </section>
      <section aria-label={`Recent ${word}`} className={card}>
        <SectionTitle
          icon={kind === "income" ? ArrowDownLeft : ArrowUpRight}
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
        {list.length > 1 ? (
          <div className="mt-4">
            <FilterBar label={`Filter ${word}`} shown={found.length} total={list.length} onClear={filtered ? clear : undefined}>
              <SearchBox label={`Search ${word}`} placeholder={`Search ${word}`} value={query} onChange={setQuery} />
              <FilterSelect label="Category" icon={Layers} value={category} any={ANY_CATEGORY} options={[...new Set(list.map((t) => t.category))]} optionIcon={(o) => iconOf(o, Layers)} onChange={setCategory} />
              <SortSelect value={sort} options={SORTS} onChange={setSort} />
            </FilterBar>
          </div>
        ) : null}
        {found.length ? (
          <ul className="mt-2 divide-y divide-line">
            {(all ? found : found.slice(0, FIRST_ROWS)).map((t) => (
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
                    <IconTile icon={iconOf(t.category, DollarSign)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{t.what}</span>
                      <span className="block truncate text-xs text-muted">{[formatDate(t.date), t.party, t.repeats ? `repeats ${t.repeats.toLowerCase()}` : "", t.deductible ? "tax deductible" : ""].filter(Boolean).join(", ")}</span>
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
          <p className="mt-4 text-sm text-muted">{filtered ? `No ${word} matches.` : "Nothing recorded for this period."}</p>
        )}
        {found.length > FIRST_ROWS ? (
          <button type="button" className={cn(moreLink, "mt-3 min-h-8")} onClick={() => setAll(!all)}>
            {all ? <ChevronUp aria-hidden="true" className="size-4" /> : <ChevronDown aria-hidden="true" className="size-4" />} {all ? "Show less" : `Show all ${found.length}`}
          </button>
        ) : null}
      </section>
    </>
  );
}

type TxnValues = Pick<Txn, "what" | "category" | "amount" | "date" | "party" | "repeats" | "deductible">;

function TxnForm({ kind, initial, save, onSave, onCancel }: { kind: "income" | "expense"; initial?: TxnValues; save: string; onSave: (v: TxnValues) => void; onCancel: () => void }) {
  const [f, setF] = useState({ what: initial?.what ?? "", category: initial?.category ?? CATEGORIES[kind][0], amount: initial ? String(initial.amount) : "", date: initial?.date ?? today(), party: initial?.party ?? "", repeats: initial?.repeats ?? "", deductible: initial?.deductible ?? false });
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
        onSave({ what: f.what.trim(), category: f.category, amount, date: f.date || today(), party: f.party.trim() || undefined, repeats: f.repeats || undefined, deductible: f.deductible || undefined });
      }}
    >
      {!initial ? (
        <AiFill
          example={kind === "income" ? "$2,800 rent on 1 December" : "Plumber $180 yesterday"}
          onFill={(note) => {
            const n = readNote(note, "past");
            setF({ ...f, what: n.text || f.what, amount: n.amount || f.amount, date: n.dates[0] ?? f.date, repeats: n.repeats || f.repeats, category: pickKind(note, WORDS[kind], f.category) });
            setError({});
          }}
        />
      ) : null}
      <TextField label="What" value={f.what} placeholder={kind === "income" ? "e.g. Rent received" : "e.g. Plumber"} error={error.what} onChange={(e) => setF({ ...f, what: e.target.value })} />
      <SelectField label="Category" value={f.category} options={CATEGORIES[kind]} onChange={(v) => setF({ ...f, category: v || f.category })} />
      <TextField label="Amount" inputMode="decimal" value={f.amount} placeholder="0" error={error.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
      <TextField label="Date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
      <TextField label={kind === "income" ? "Paid by" : "Paid to"} optional value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} />
      <SelectField label="Repeats" optional value={f.repeats} options={REPEATS} onChange={(repeats) => setF({ ...f, repeats })} />
      {kind === "expense" ? (
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm sm:col-span-full">
          <input type="checkbox" className="size-4 accent-gold" checked={f.deductible} onChange={(e) => setF({ ...f, deductible: e.target.checked })} /> Tax deductible
        </label>
      ) : null}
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
          const next = { id: loan?.id ?? uid(), lender: f.lender.trim(), balance, original: Math.max(balance, toNumber(f.original)), rate: toNumber(f.rate), repayment: toNumber(f.repayment), started: loan?.started ?? "", repayments: loan?.repayments, propertyId: pid };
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
      <Empty icon={Landmark} art="feature-financials" title="No home loan added" text="Add your loan to see what you owe and how much is paid off.">
        <button type="button" className={btnGold("sm")} onClick={() => setEditing(true)}>
          <Plus aria-hidden="true" className="size-3.5" /> Add home loan
        </button>
      </Empty>
    );

  const paid = loan.original ? Math.round((1 - loan.balance / loan.original) * 100) : 0;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi feature icon={Landmark} label="Still owing" value={money(loan.balance)} note={`Borrowed ${money(loan.original)}`} />
        <Kpi icon={Percent} label="Interest rate" value={`${loan.rate}%`} />
        <Kpi icon={Repeat} label="Monthly repayment" value={money(loan.repayment)} />
        <Kpi icon={TrendingUp} label="Interest a year" value={money((loan.balance * loan.rate) / 100)} note="At today's balance" />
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
        <div aria-hidden="true" className="mt-4 h-2 rounded-full bg-sand">
          <div className="h-full rounded-full bg-gold" style={{ width: `${paid}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">{paid}% paid off</p>
      </section>
      <Repayments loan={loan} money={money} />
    </>
  );
}

/** Repayments logged against the loan: only the part that isn't interest brings down what is owed. */
function Repayments({ loan, money }: { loan: Loan; money: (n: number) => string }) {
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ amount: "", interest: "", date: today() });
  const [error, setError] = useState("");
  const list = [...(loan.repayments ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section aria-label="Repayments" className={card}>
      <SectionTitle
        icon={Repeat}
        title="Repayments"
        right={
          !adding ? (
            <button
              type="button"
              className={btnOutline("sm")}
              onClick={() => {
                setF({ amount: String(loan.repayment || ""), interest: String(Math.round((loan.balance * loan.rate) / 1200) || ""), date: today() });
                setAdding(true);
              }}
            >
              <Plus aria-hidden="true" className="size-3.5" /> Log a repayment
            </button>
          ) : null
        }
      />
      {adding ? (
        <form
          className={cn(formPanel, "mt-3 lg:grid-cols-3")}
          aria-label="Log a repayment"
          onSubmit={(e) => {
            e.preventDefault();
            const amount = toNumber(f.amount);
            const interest = toNumber(f.interest);
            if (!amount) return setError("Enter an amount.");
            if (interest > amount) return setError("The interest is more than the repayment.");
            update((st) => ({ loans: st.loans.map((x) => (x.id === loan.id ? { ...x, sample: false, balance: Math.max(0, x.balance - (amount - interest)), repayments: [...(x.repayments ?? []), { id: uid(), date: f.date || today(), amount, interest }] } : x)) }));
            setError("");
            setAdding(false);
          }}
        >
          <TextField label="Amount" inputMode="decimal" value={f.amount} error={error} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          <TextField label="Of which interest" optional inputMode="decimal" value={f.interest} onChange={(e) => setF({ ...f, interest: e.target.value })} />
          <TextField label="Date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <FormButtons save="Save repayment" onCancel={() => setAdding(false)} />
        </form>
      ) : null}
      {list.length ? (
        <ul className="mt-2 divide-y divide-line">
          {list.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span>
                <span className="block font-medium">{formatDate(r.date)}</span>
                <span className="block text-xs text-muted">
                  {money(r.interest)} interest, {money(r.amount - r.interest)} off the loan
                </span>
              </span>
              <span className="font-medium tabular-nums">{money(r.amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">No repayments logged yet.</p>
      )}
    </section>
  );
}

/** Profit and loss on one page: each kind of income, each kind of expense, and what is left. */
function Statement({ list, period, money }: { list: Txn[]; period: string; money: (n: number) => string }) {
  const parts = (["income", "expense"] as const).map((k) => {
    const rows = byCategory(list.filter((t) => t.kind === k));
    return { k, rows, total: rows.reduce((n, r) => n + r.total, 0) };
  });
  const net = parts[0].total - parts[1].total;
  if (!list.length) return null;
  return (
    <section aria-label="Profit and loss" className={card}>
      <SectionTitle icon={ListChecks} title="Profit and loss" right={<span className="text-sm text-muted">{period}</span>} />
      <table className="mt-4 w-full text-sm">
        {parts.map(({ k, rows, total }) => (
          <tbody key={k}>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="py-1.5 text-left font-normal text-muted">
                  {r.label}
                </th>
                <td className="py-1.5 text-right tabular-nums">{money(r.total)}</td>
              </tr>
            ))}
            <tr className="border-t border-line font-medium">
              <th scope="row" className="pb-5 pt-2 text-left font-medium">
                {k === "income" ? "Total income" : "Total expenses"}
              </th>
              <td className="pb-5 pt-2 text-right tabular-nums">{money(total)}</td>
            </tr>
          </tbody>
        ))}
        <tbody>
          <tr className="border-t-2 border-gold">
            <th scope="row" className="pt-3 text-left font-display text-lg font-medium">
              {net >= 0 ? "Profit" : "Loss"}
            </th>
            <td className={cn("pt-3 text-right font-display text-lg tabular-nums", net < 0 && "text-danger")}>{money(Math.abs(net))}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

const ALERTS = ["80%", "90%", "100%"];

/** Spending limits by category, against what was really spent this month or this year. */
function Budgets({ budgets, txns, money, pid }: { budgets: Budget[]; txns: Txn[]; money: (n: number) => string; pid: string }) {
  const [period, setPeriod] = useState<Budget["period"]>("Monthly");
  const [adding, setAdding] = useState(false);
  const row = useRowState();
  const since = today().slice(0, period === "Monthly" ? 7 : 4);
  const list = budgets
    .filter((b) => b.period === period)
    .map((b) => {
      const spent = sum(txns, (t) => t.kind === "expense" && t.category === b.category && t.date.startsWith(since));
      const used = b.amount ? Math.round((spent / b.amount) * 100) : 0;
      return { ...b, spent, used, state: spent > b.amount ? "over" : used >= b.alertAt ? "near" : "ok" };
    })
    .sort((a, b) => b.used - a.used);
  const limit = list.reduce((n, b) => n + b.amount, 0);
  const spent = list.reduce((n, b) => n + b.spent, 0);
  const taken = list.map((b) => b.category);
  const free = CATEGORIES.expense.filter((c) => !taken.includes(c));
  const when = period === "Monthly" ? "this month" : "this year";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          label="Budget period"
          value={period}
          onChange={(v) => {
            setPeriod(v);
            setAdding(false);
          }}
          options={[
            { id: "Monthly", label: "This month" },
            { id: "Yearly", label: "This year" },
          ]}
        />
        {!adding && free.length ? (
          <button type="button" className={btnGold("sm")} onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-3.5" /> Set a budget
          </button>
        ) : null}
      </div>
      {adding ? (
        <BudgetForm
          options={free}
          onCancel={() => setAdding(false)}
          onSave={(v) => {
            update((st) => ({ budgets: [...st.budgets, { id: uid(), ...v, period, propertyId: pid }] }));
            setAdding(false);
          }}
        />
      ) : null}
      {list.length ? (
        <section aria-label="Budgets" className={card}>
          <p className="font-display text-3xl">{money(Math.abs(limit - spent))}</p>
          <p className={cn("mt-1 text-sm", spent > limit ? "text-danger" : "text-muted")}>
            {spent > limit ? "over budget" : "left to spend"} {when}. {money(spent)} of {money(limit)} used.
          </p>
          <ul className="mt-5 divide-y divide-line border-t border-line">
            {list.map((b) => (
              <li key={b.id} className="py-4">
                {row.editing === b.id ? (
                  <BudgetForm
                    initial={b}
                    options={[b.category, ...free]}
                    onCancel={() => row.edit(null)}
                    onSave={(v) => {
                      update((st) => ({ budgets: st.budgets.map((x) => (x.id === b.id ? { ...x, ...v, sample: false } : x)) }));
                      row.edit(null);
                    }}
                  />
                ) : row.deleting === b.id ? (
                  <ConfirmDelete what="budget" onNo={() => row.del(null)} onYes={() => update((st) => ({ budgets: st.budgets.filter((x) => x.id !== b.id) }))} />
                ) : (
                  <div className="flex items-center gap-3">
                    <IconTile icon={iconOf(b.category, DollarSign)} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                        <span className="flex items-center gap-2 font-medium">
                          {b.category}
                          {b.state === "over" ? (
                            <Badge tone="danger" icon={CircleAlert}>
                              Over by {money(b.spent - b.amount)}
                            </Badge>
                          ) : b.state === "near" ? (
                            <Badge tone="gold">{b.used}% used</Badge>
                          ) : null}
                        </span>
                        <span className="tabular-nums text-muted">
                          {money(b.spent)} of {money(b.amount)}
                        </span>
                      </div>
                      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
                        <div className={cn("h-full rounded-full", b.state === "over" ? "bg-danger" : "bg-gold")} style={{ width: `${Math.min(100, b.used)}%` }} />
                      </div>
                    </div>
                    <RowActions name={`${b.category} budget`} onEdit={() => row.edit(b.id)} onDelete={() => row.del(b.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : adding ? null : (
        <Empty icon={Gauge} title={period === "Monthly" ? "No monthly budgets yet" : "No yearly budgets yet"} text="Set a limit for repairs, rates or insurance, and see a warning before you go over." />
      )}
    </>
  );
}

function BudgetForm({ initial, options, onSave, onCancel }: { initial?: Budget; options: string[]; onSave: (v: Pick<Budget, "category" | "amount" | "alertAt">) => void; onCancel: () => void }) {
  const [f, setF] = useState({ category: initial?.category ?? options[0], amount: initial ? String(initial.amount) : "", alertAt: `${initial?.alertAt ?? 80}%` });
  const [error, setError] = useState("");
  return (
    <form
      className={cn(inset, "grid grid-cols-1 gap-3 p-4 sm:grid-cols-3")}
      aria-label={initial ? `Edit ${initial.category} budget` : "Set a budget"}
      onSubmit={(e) => {
        e.preventDefault();
        const amount = toNumber(f.amount);
        if (!amount) return setError("Enter an amount.");
        onSave({ category: f.category, amount, alertAt: parseInt(f.alertAt, 10) });
      }}
    >
      <SelectField label="Category" value={f.category} options={options} onChange={(v) => setF({ ...f, category: v || f.category })} />
      <TextField label="Limit" inputMode="decimal" value={f.amount} placeholder="e.g. 500" error={error} onChange={(e) => setF({ ...f, amount: e.target.value })} />
      <SelectField label="Warn me at" value={f.alertAt} options={ALERTS} onChange={(v) => setF({ ...f, alertAt: v || f.alertAt })} />
      <FormButtons save="Save budget" onCancel={onCancel} />
    </form>
  );
}

function Reports({ list, period, street, accountant }: { list: Txn[]; period: string; street: string; accountant: string }) {
  const reports: { title: string; text: string; rows: () => (string | number)[][] }[] = [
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
  const deductible = list.filter((t) => t.deductible);
  if (deductible.length)
    reports.push({ title: "Tax deductible expenses", text: `${deductible.length} marked as deductible.`, rows: () => [["Date", "What", "Paid to", "Category", "Amount"], ...deductible.map((t) => [t.date, t.what, t.party ?? "", t.category, t.amount])] });
  return (
    <section aria-label="Reports" className={cn(panel, "divide-y divide-line")}>
      {reports.map((r) => (
        <div key={r.title} className="flex flex-wrap items-center gap-3 px-5 py-4">
          <IconTile icon={FileSpreadsheet} size="md" />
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

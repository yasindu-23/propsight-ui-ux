"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, LayoutGrid, List, Plus, Receipt, Search, Sparkles, Undo2, Wrench } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { formatDate, formatMoney, ofProperty, uid, update, type IssueItem, type Priority, type Quote } from "@/lib/app-store";
import { btnGold, btnOutline, cn, input } from "@/lib/ui";
import { Badge, Empty, Kpi, SectionTitle, Tabs, ViewToggle, card, moreLink, type Tone } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { ConfirmDelete, FormButtons, RowActions, formPanel, toNumber, today, useRowState, type SectionProps } from "./shared";

type View = "overview" | "current" | "previous" | "history";
const TRADES = ["Plumber", "Electrician", "Handyman", "Painter", "Gardener", "Other"];
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
export const priorityTone: Record<Priority, Tone> = { High: "danger", Medium: "gold", Low: "muted" };

export function Maintenance({ s, p, pid }: SectionProps) {
  const [view, setView] = useState<View>("overview");
  const [adding, setAdding] = useState<"repair" | "quote" | null>(null);
  const open = ofProperty(s.issues, pid);
  const done = ofProperty(s.repairHistory, pid).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const quotes = ofProperty(s.quotes, pid);
  const waiting = quotes.filter((q) => q.status === "Waiting");
  const money = (n: number) => formatMoney(n, p.country);
  const spent = done.reduce((n, d) => n + (d.cost ?? 0), 0);
  const scheduled = open.filter((i) => i.date).length;

  // Everything that has happened, newest first.
  const history = [
    ...done.map((d) => ({ id: d.id, date: d.date ?? "", title: `${d.title} finished`, text: [d.trade, d.cost ? money(d.cost) : ""].filter(Boolean).join(" · ") })),
    ...quotes.map((q) => ({ id: q.id, date: q.date, title: `Quote ${q.status === "Waiting" ? "received" : q.status.toLowerCase()}: ${q.title}`, text: `${q.trade} · ${money(q.amount)}` })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const start = (what: "repair" | "quote") => {
    setAdding(what);
    setView("current");
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <Tabs
        label="Maintenance view"
        value={view}
        onChange={setView}
        options={[
          { id: "overview", label: "Overview" },
          { id: "current", label: "Current", count: open.length },
          { id: "previous", label: "Previous", count: done.length },
          { id: "history", label: "History" },
        ]}
      />

      {view === "overview" ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="Open repairs" value={String(open.length)} note={open.length ? "Awaiting action" : "Nothing outstanding"} tone={open.length ? "gold" : "muted"} />
            <Kpi label="Scheduled" value={String(scheduled)} note="With a date booked" />
            <Kpi label="Quotes waiting" value={String(waiting.length)} note={waiting.length ? "Need your answer" : "All answered"} tone={waiting.length ? "gold" : "muted"} />
            <Kpi label="Spent on repairs" value={money(spent)} note={`${done.length} finished`} />
          </div>
          <section aria-label="Coming up" className={card}>
            <SectionTitle
              icon={Wrench}
              title="Coming up"
              right={
                <button type="button" className={btnGold("sm")} onClick={() => start("repair")}>
                  <Plus aria-hidden="true" className="size-3.5" /> New maintenance
                </button>
              }
            />
            {open.length ? (
              <ul className="mt-2 divide-y divide-line">
                {open.slice(0, 5).map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{i.title}</span>
                      <span className="block text-xs text-muted">{i.date ? `Booked for ${formatDate(i.date)}` : "No date booked"}</span>
                    </span>
                    <Badge tone={priorityTone[i.priority ?? "Medium"]}>{i.priority ?? "Medium"}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted">No open repairs. Add one when something needs fixing.</p>
            )}
            {open.length ? (
              <button type="button" className={cn(moreLink, "mt-3 min-h-8")} onClick={() => setView("current")}>
                See details
              </button>
            ) : null}
          </section>
        </>
      ) : null}

      {view === "current" ? <Current open={open} waiting={waiting} money={money} pid={pid} street={tidy(p.street)} adding={adding} setAdding={setAdding} /> : null}

      {view === "previous" ? <Previous done={done} money={money} pid={pid} /> : null}

      {view === "history" ? (
        <section aria-label="History" className={card}>
          <SectionTitle icon={Wrench} title="History" />
          {history.length ? (
            <ol className="mt-3 space-y-4 border-l border-line pl-5">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span aria-hidden="true" className="absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-white bg-gold" />
                  <p className="text-sm">{h.title}</p>
                  <p className="text-xs text-muted">{[formatDate(h.date), h.text].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-xs text-muted">Finished repairs and quotes will show here.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}

function Current({ open, waiting, money, pid, street, adding, setAdding }: { open: IssueItem[]; waiting: Quote[]; money: (n: number) => string; pid: string; street: string; adding: "repair" | "quote" | null; setAdding: (v: "repair" | "quote" | null) => void }) {
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [prio, setPrio] = useState<"all" | Priority>("all");
  const row = useRowState();
  const q = query.trim().toLowerCase();
  const shown = open.filter((i) => (!q || `${i.title} ${i.notes} ${i.trade ?? ""}`.toLowerCase().includes(q)) && (prio === "all" || (i.priority ?? "Medium") === prio));

  const answer = (quote: Quote, status: "Accepted" | "Declined") =>
    update((st) => ({
      quotes: st.quotes.map((x) => (x.id === quote.id ? { ...x, status, sample: false } : x)),
      // Saying yes to a quote puts the job on the list.
      ...(status === "Accepted" ? { issues: [...st.issues, { id: uid(), title: quote.title, notes: `Quote accepted: ${money(quote.amount)}`, trade: quote.trade, priority: "Medium" as const, status: "Open" as const, cost: quote.amount, propertyId: pid }] } : {}),
    }));

  const finish = (i: IssueItem) =>
    update((st) => ({ issues: st.issues.filter((x) => x.id !== i.id), repairHistory: [{ ...i, status: "Done", date: today(), propertyId: pid, sample: false }, ...st.repairHistory] }));

  return (
    <div className="space-y-4 sm:space-y-5">
      <section aria-label="Current maintenance" className={cn(card, "space-y-4")}>
        <SectionTitle
          icon={Wrench}
          title="Current maintenance"
          right={
            <div className="flex flex-wrap gap-2">
              <Link href={`/assistant?ask=${encodeURIComponent(`What repairs are logged at ${street}?`)}`} className={btnOutline("sm")}>
                <Sparkles aria-hidden="true" className="size-3.5" /> Do with AI
              </Link>
              <button type="button" className={btnOutline("sm")} onClick={() => setAdding("quote")}>
                <Receipt aria-hidden="true" className="size-3.5" /> Add quote
              </button>
              <button type="button" className={btnGold("sm")} onClick={() => setAdding("repair")}>
                <Plus aria-hidden="true" className="size-3.5" /> New maintenance
              </button>
            </div>
          }
        />

        {adding === "repair" ? (
          <RepairForm
            save="Save maintenance"
            onCancel={() => setAdding(null)}
            onSave={(v) => {
              update((st) => ({ issues: [...st.issues, { id: uid(), ...v, propertyId: pid }] }));
              setAdding(null);
            }}
          />
        ) : null}
        {adding === "quote" ? (
          <QuoteForm
            onCancel={() => setAdding(null)}
            onSave={(v) => {
              update((st) => ({ quotes: [...st.quotes, { id: uid(), ...v, date: today(), status: "Waiting", propertyId: pid }] }));
              setAdding(null);
            }}
          />
        ) : null}

        {open.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-48 flex-1">
              <span className="sr-only">Search maintenance</span>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <input type="search" className={cn(input, "pl-9")} placeholder="Search maintenance" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <Tabs label="Priority" value={prio} onChange={setPrio} options={[{ id: "all", label: "All" }, ...PRIORITIES.map((x) => ({ id: x, label: x }))]} />
            <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
          </div>
        ) : null}

        {waiting.length ? (
          <div>
            <h4 className="text-xs font-semibold text-muted">Quotes for action</h4>
            <ul className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
              {waiting.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card p-4">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{x.title}</span>
                    <span className="block text-xs text-muted">
                      {x.trade} · {formatDate(x.date)}
                    </span>
                    <span className="mt-1 block font-display text-xl">{money(x.amount)}</span>
                  </span>
                  <span className="flex gap-2">
                    <button type="button" className={btnOutline("sm")} onClick={() => answer(x, "Accepted")}>
                      <Check aria-hidden="true" className="size-3.5" /> Accept<span className="sr-only">: {x.title}</span>
                    </button>
                    <button type="button" className={btnOutline("sm")} onClick={() => answer(x, "Declined")}>
                      Decline<span className="sr-only">: {x.title}</span>
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <h4 className="text-xs font-semibold text-muted">Scheduled &amp; to do</h4>
          {shown.length ? (
            <ul className={cn("mt-2 grid grid-cols-1 gap-3", layout === "grid" && "md:grid-cols-2")}>
              {shown.map((i) => (
                <li key={i.id} className="rounded-xl border border-line bg-white p-4">
                  {row.editing === i.id ? (
                    <RepairForm
                      initial={i}
                      save="Save changes"
                      onCancel={() => row.edit(null)}
                      onSave={(v) => {
                        update((st) => ({ issues: st.issues.map((x) => (x.id === i.id ? { ...x, ...v, sample: false } : x)) }));
                        row.edit(null);
                      }}
                    />
                  ) : row.deleting === i.id ? (
                    <ConfirmDelete what="repair" onNo={() => row.del(null)} onYes={() => update((st) => ({ issues: st.issues.filter((x) => x.id !== i.id) }))} />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                          {i.title} <Badge tone={priorityTone[i.priority ?? "Medium"]}>{i.priority ?? "Medium"}</Badge>
                        </p>
                        {i.notes ? <p className="mt-1 text-xs text-muted">{i.notes}</p> : null}
                        <p className="mt-1 text-xs text-muted">{[i.trade, i.date ? `Booked for ${formatDate(i.date)}` : "No date booked"].filter(Boolean).join(" · ")}</p>
                      </div>
                      <span className="flex items-center gap-1">
                        <button type="button" className={btnOutline("sm")} onClick={() => finish(i)}>
                          <Check aria-hidden="true" className="size-3.5" /> Mark fixed<span className="sr-only">: {i.title}</span>
                        </button>
                        <RowActions name={i.title} onEdit={() => row.edit(i.id)} onDelete={() => row.del(i.id)} />
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">{open.length ? "Nothing matches these filters." : "No open repairs. Add one when something needs fixing."}</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Previous({ done, money, pid }: { done: IssueItem[]; money: (n: number) => string; pid: string }) {
  const row = useRowState();
  if (!done.length) return <Empty icon={Wrench} title="No previous maintenance" text="Repairs you mark as fixed will show here." />;
  return (
    <section aria-label="Previous maintenance" className={card}>
      <SectionTitle icon={Wrench} title="Previous maintenance" />
      <ul className="mt-2 divide-y divide-line">
        {done.map((d) => (
          <li key={d.id} className="py-3">
            {row.deleting === d.id ? (
              <ConfirmDelete what="record" onNo={() => row.del(null)} onYes={() => update((st) => ({ repairHistory: st.repairHistory.filter((x) => x.id !== d.id) }))} />
            ) : row.editing === d.id ? (
              <RepairForm
                initial={d}
                cost
                save="Save changes"
                onCancel={() => row.edit(null)}
                onSave={(v) => {
                  update((st) => ({ repairHistory: st.repairHistory.map((x) => (x.id === d.id ? { ...x, ...v, status: "Done", sample: false } : x)) }));
                  row.edit(null);
                }}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{d.title}</span>
                  <span className="block text-xs text-muted">{[d.trade, d.date ? `Finished ${formatDate(d.date)}` : ""].filter(Boolean).join(" · ")}</span>
                </span>
                {d.cost ? <span className="text-sm font-medium tabular-nums">{money(d.cost)}</span> : null}
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    className={btnOutline("sm")}
                    onClick={() => update((st) => ({ repairHistory: st.repairHistory.filter((x) => x.id !== d.id), issues: [...st.issues, { ...d, status: "Open", date: "", propertyId: pid, sample: false }] }))}
                  >
                    <Undo2 aria-hidden="true" className="size-3.5" /> Reopen<span className="sr-only"> {d.title}</span>
                  </button>
                  <RowActions name={d.title} onEdit={() => row.edit(d.id)} onDelete={() => row.del(d.id)} />
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

type RepairValues = Pick<IssueItem, "title" | "notes" | "trade" | "priority" | "date" | "status" | "cost">;

function RepairForm({ initial, save, cost, onSave, onCancel }: { initial?: IssueItem; save: string; cost?: boolean; onSave: (v: RepairValues) => void; onCancel: () => void }) {
  const [f, setF] = useState({ title: initial?.title ?? "", notes: initial?.notes ?? "", trade: initial?.trade ?? "", priority: initial?.priority ?? "Medium", date: initial?.date ?? "", cost: initial?.cost ? String(initial.cost) : "" });
  const [error, setError] = useState("");
  return (
    <form
      className={cn(formPanel, "lg:grid-cols-3")}
      aria-label={save}
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim()) return setError("Say what needs fixing.");
        onSave({ title: f.title.trim(), notes: f.notes.trim(), trade: f.trade, priority: f.priority as Priority, date: f.date, status: f.date ? "Scheduled" : "Open", cost: toNumber(f.cost) || undefined });
      }}
    >
      <TextField label="What needs fixing" value={f.title} placeholder="e.g. Leaking bathroom tap" error={error} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <SelectField label="Trade" optional value={f.trade} options={TRADES} onChange={(trade) => setF({ ...f, trade })} />
      <SelectField label="Priority" value={f.priority} options={PRIORITIES} onChange={(v) => setF({ ...f, priority: (v || f.priority) as Priority })} />
      <TextField label={cost ? "Finished on" : "Booked for"} optional type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
      {cost ? <TextField label="Cost" optional inputMode="decimal" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /> : null}
      <TextField className={cn(!cost && "lg:col-span-2")} label="Notes" optional value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      <FormButtons save={save} onCancel={onCancel} />
    </form>
  );
}

function QuoteForm({ onSave, onCancel }: { onSave: (v: { title: string; trade: string; amount: number }) => void; onCancel: () => void }) {
  const [f, setF] = useState({ title: "", trade: "Plumber", amount: "" });
  const [error, setError] = useState<{ title?: string; amount?: string }>({});
  return (
    <form
      className={cn(formPanel, "lg:grid-cols-3")}
      aria-label="Add a quote"
      onSubmit={(e) => {
        e.preventDefault();
        const bad = { title: f.title.trim() ? undefined : "Say what the quote is for.", amount: toNumber(f.amount) ? undefined : "Enter an amount." };
        if (bad.title || bad.amount) return setError(bad);
        onSave({ title: f.title.trim(), trade: f.trade, amount: toNumber(f.amount) });
      }}
    >
      <TextField label="Quote for" value={f.title} placeholder="e.g. Repaint the fence" error={error.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <SelectField label="Trade" value={f.trade} options={TRADES} onChange={(v) => setF({ ...f, trade: v || f.trade })} />
      <TextField label="Amount" inputMode="decimal" value={f.amount} placeholder="0" error={error.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
      <FormButtons save="Save quote" onCancel={onCancel} />
    </form>
  );
}

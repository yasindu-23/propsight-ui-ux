"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarCheck, Check, CheckCheck, Download, Flag, Hammer, HardHat, History, LayoutDashboard, LayoutGrid, List, ListChecks, Plus, Receipt, ReceiptText, Sparkles, Undo2, Wallet, Wrench, X } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { formatDate, formatMoney, ofProperty, uid, update, type IssueItem, type Priority, type Quote } from "@/lib/app-store";
import { pickKind, readNote, tradeWords } from "@/lib/ai-fill";
import { saveCsv } from "@/lib/csv";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn, focusRing, input } from "@/lib/ui";
import { AiFill, Badge, Empty, FilterBar, FilterSelect, IconTile, Kpi, Modal, SearchBox, SectionTitle, SortSelect, Tabs, ViewToggle, card, inset, moreLink, type Tone } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { ConfirmDelete, FormButtons, RowActions, formPanel, toNumber, today, useRowState, type SectionProps } from "./shared";

type View = "overview" | "current" | "previous" | "history";
const TRADES = ["Plumber", "Electrician", "Handyman", "Painter", "Gardener", "Other"];
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
const ANY_PRIORITY = "All priorities";
const ANY_TRADE = "All trades";
const DONE_SORTS = ["Newest first", "Oldest first", "Highest cost"] as const;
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
    ...done.map((d) => ({ id: d.id, date: d.date ?? "", title: `${d.title} finished`, text: [d.trade, d.cost ? money(d.cost) : ""].filter(Boolean).join(", "), icon: CheckCheck })),
    ...quotes.map((q) => ({ id: q.id, date: q.date, title: `Quote ${q.status === "Waiting" ? "received" : q.status.toLowerCase()}: ${q.title}`, text: `${q.trade}, ${money(q.amount)}`, icon: ReceiptText })),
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
          { id: "overview", label: "Overview", icon: LayoutDashboard },
          { id: "current", label: "Current", icon: Hammer, count: open.length },
          { id: "previous", label: "Previous", icon: CheckCheck, count: done.length },
          { id: "history", label: "History", icon: History },
        ]}
      />

      {view === "overview" ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi icon={Wrench} label="Open repairs" value={String(open.length)} note={open.length ? "Awaiting action" : "Nothing outstanding"} tone={open.length ? "gold" : "muted"} />
            <Kpi icon={CalendarCheck} label="Scheduled" value={String(scheduled)} note="With a date booked" />
            <Kpi icon={ReceiptText} label="Quotes waiting" value={String(waiting.length)} note={waiting.length ? "Need your answer" : "All answered"} tone={waiting.length ? "gold" : "muted"} />
            <Kpi icon={Wallet} label="Spent on repairs" value={money(spent)} note={`${done.length} finished`} />
          </div>
          <section aria-label="Coming up" className={card}>
            <SectionTitle
              icon={CalendarCheck}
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
                  <li key={i.id} className="flex items-center gap-3 py-3">
                    <IconTile icon={iconOf(i.trade, Wrench)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{i.title}</span>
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
                See details <ArrowRight aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </section>
          {spent ? <SpendByTrade done={done} money={money} /> : null}
        </>
      ) : null}

      {view === "current" ? <Current open={open} waiting={waiting} money={money} pid={pid} street={tidy(p.street)} adding={adding} setAdding={setAdding} /> : null}

      {view === "previous" ? <Previous done={done} money={money} pid={pid} street={tidy(p.street)} /> : null}

      {view === "history" ? (
        <section aria-label="History" className={card}>
          <SectionTitle icon={History} title="History" />
          {history.length ? (
            <ol className="ml-4 mt-5 space-y-5 border-l border-line pl-8">
              {history.map((h) => (
                <li key={h.id} className="relative min-h-8">
                  <IconTile icon={h.icon} className="absolute -left-12 top-0 bg-peach text-gold-text ring-4 ring-white" />
                  <p className="text-sm font-medium">{h.title}</p>
                  <p className="text-xs text-muted">{[formatDate(h.date), h.text].filter(Boolean).join(", ")}</p>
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
  const [prio, setPrio] = useState(ANY_PRIORITY);
  const [trade, setTrade] = useState(ANY_TRADE);
  const row = useRowState();
  const [stepsFor, setStepsFor] = useState<string | null>(null);
  const job = open.find((i) => i.id === stepsFor);
  const q = query.trim().toLowerCase();
  const shown = open.filter((i) => (!q || `${i.title} ${i.notes} ${i.trade ?? ""}`.toLowerCase().includes(q)) && (prio === ANY_PRIORITY || (i.priority ?? "Medium") === prio) && (trade === ANY_TRADE || (i.trade || "Other") === trade));
  const filtered = !!q || prio !== ANY_PRIORITY || trade !== ANY_TRADE;
  const clear = () => {
    setQuery("");
    setPrio(ANY_PRIORITY);
    setTrade(ANY_TRADE);
  };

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
          <FilterBar label="Filter maintenance" shown={shown.length} total={open.length} onClear={filtered ? clear : undefined}>
            <SearchBox label="Search maintenance" placeholder="Search maintenance" value={query} onChange={setQuery} />
            <FilterSelect label="Priority" icon={Flag} value={prio} any={ANY_PRIORITY} options={PRIORITIES} onChange={setPrio} />
            <FilterSelect label="Trade" icon={HardHat} value={trade} any={ANY_TRADE} options={[...new Set(open.map((i) => i.trade || "Other"))]} optionIcon={(o) => iconOf(o, HardHat)} onChange={setTrade} />
            <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
          </FilterBar>
        ) : null}

        {waiting.length ? (
          <div>
            <h4 className="text-sm font-medium text-body">Quotes for action</h4>
            <ul className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
              {waiting.map((x) => (
                <li key={x.id} className={cn(inset, "flex flex-wrap items-center gap-3 p-4")}>
                  <IconTile icon={ReceiptText} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{x.title}</span>
                    <span className="block text-xs text-muted">
                      {x.trade}, {formatDate(x.date)}
                    </span>
                    <span className="mt-1 block font-display text-xl">{money(x.amount)}</span>
                  </span>
                  <span className="flex gap-2">
                    <button type="button" className={btnOutline("sm")} onClick={() => answer(x, "Accepted")}>
                      <Check aria-hidden="true" className="size-3.5" /> Accept<span className="sr-only">: {x.title}</span>
                    </button>
                    <button type="button" className={btnOutline("sm")} onClick={() => answer(x, "Declined")}>
                      <X aria-hidden="true" className="size-3.5" /> Decline<span className="sr-only">: {x.title}</span>
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <h4 className="text-sm font-medium text-body">Scheduled &amp; to do</h4>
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
                    <div className="flex flex-wrap items-center gap-3">
                      <IconTile icon={iconOf(i.trade, Wrench)} size="md" />
                      <div className="min-w-0 flex-1 basis-40">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                          {i.title} <Badge tone={priorityTone[i.priority ?? "Medium"]}>{i.priority ?? "Medium"}</Badge>
                        </p>
                        {i.notes ? <p className="mt-1 text-xs text-muted">{i.notes}</p> : null}
                        <p className="mt-1 text-xs text-muted">{[i.trade, i.date ? `Booked for ${formatDate(i.date)}` : "No date booked"].filter(Boolean).join(", ")}</p>
                      </div>
                      <span className="flex flex-wrap items-center gap-1">
                        <button type="button" aria-haspopup="dialog" className={btnOutline("sm")} onClick={() => setStepsFor(i.id)}>
                          <ListChecks aria-hidden="true" className="size-3.5" /> {i.steps?.length ? `${i.steps.filter((x) => x.done).length}/${i.steps.length} steps` : "Steps"}
                          <span className="sr-only">: {i.title}</span>
                        </button>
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
      {job ? <StepsPopup job={job} onFixed={() => finish(job)} onClose={() => setStepsFor(null)} /> : null}
    </div>
  );
}

/** Who the repair money went to. */
function SpendByTrade({ done, money }: { done: IssueItem[]; money: (n: number) => string }) {
  const totals = new Map<string, number>();
  done.forEach((d) => d.cost && totals.set(d.trade || "Other", (totals.get(d.trade || "Other") ?? 0) + d.cost));
  const rows = [...totals].sort((a, b) => b[1] - a[1]);
  const top = rows[0]?.[1] || 1;
  return (
    <section aria-label="Spent by trade" className={card}>
      <SectionTitle icon={Wallet} title="Spent by trade" />
      <ul className="mt-4 space-y-4">
        {rows.map(([trade, total]) => (
          <li key={trade} className="flex items-center gap-3">
            <IconTile icon={iconOf(trade, HardHat)} />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-3 text-sm">
                <span>{trade}</span>
                <span className="tabular-nums">{money(total)}</span>
              </div>
              <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-sand">
                <div className="h-full rounded-full bg-gold" style={{ width: `${(total / top) * 100}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const setSteps = (id: string, steps: NonNullable<IssueItem["steps"]>) => update((st) => ({ issues: st.issues.map((x) => (x.id === id ? { ...x, steps, sample: false } : x)) }));

/** A job broken into steps. Adding is one line and Enter, so a list is quick to type in. */
function StepsPopup({ job, onFixed, onClose }: { job: IssueItem; onFixed: () => void; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const steps = job.steps ?? [];
  const done = steps.filter((x) => x.done).length;
  const all = steps.length > 0 && done === steps.length;
  return (
    <Modal
      icon={ListChecks}
      title={job.title}
      text={steps.length ? `${done} of ${steps.length} steps done` : "Break the job into steps and tick them off."}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btnOutline("md")} onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className={all ? btnGold("md") : btnOutline("md")}
            onClick={() => {
              onClose();
              onFixed();
            }}
          >
            <Check aria-hidden="true" className="size-4" /> Mark fixed
          </button>
        </>
      }
    >
      {steps.length ? (
        <>
          <div aria-hidden="true" className="h-1.5 rounded-full bg-sand">
            <div className="h-full rounded-full bg-gold transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(done / steps.length) * 100}%` }} />
          </div>
          <ul className="mt-3 divide-y divide-line">
            {steps.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm">
                  <input type="checkbox" className="size-[18px] shrink-0 accent-gold" checked={x.done} onChange={() => setSteps(job.id, steps.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)))} />
                  <span className={cn("min-w-0", x.done && "text-muted line-through")}>{x.title}</span>
                </label>
                <button type="button" aria-label={`Remove step: ${x.title}`} title="Remove" onClick={() => setSteps(job.id, steps.filter((y) => y.id !== x.id))} className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-ink sm:size-8", focusRing)}>
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          setSteps(job.id, [...steps, { id: uid(), title: title.trim(), done: false }]);
          setTitle("");
        }}
      >
        <input aria-label="New step" className={input} placeholder="Add a step, e.g. Tell the tenant" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit" className={btnOutline("md")} disabled={!title.trim()}>
          <Plus aria-hidden="true" className="size-4" /> Add
        </button>
      </form>
    </Modal>
  );
}

function Previous({ done, money, pid, street }: { done: IssueItem[]; money: (n: number) => string; pid: string; street: string }) {
  const row = useRowState();
  const [query, setQuery] = useState("");
  const [trade, setTrade] = useState(ANY_TRADE);
  const [sort, setSort] = useState<string>(DONE_SORTS[0]);
  const q = query.trim().toLowerCase();
  const shown = done.filter((d) => (!q || `${d.title} ${d.notes} ${d.trade ?? ""}`.toLowerCase().includes(q)) && (trade === ANY_TRADE || (d.trade || "Other") === trade));
  if (sort === "Oldest first") shown.reverse();
  if (sort === "Highest cost") shown.sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));
  const filtered = !!q || trade !== ANY_TRADE;
  const clear = () => {
    setQuery("");
    setTrade(ANY_TRADE);
  };
  if (!done.length) return <Empty icon={Wrench} art="feature-maintenance" title="No previous maintenance" text="Repairs you mark as fixed will show here." />;
  return (
    <section aria-label="Previous maintenance" className={card}>
      <SectionTitle
        icon={CheckCheck}
        title="Previous maintenance"
        right={
          <button
            type="button"
            className={btnOutline("sm")}
            onClick={() => saveCsv(`${street} - Maintenance report`, [["Finished", "Job", "Trade", "Notes", "Cost"], ...shown.map((d) => [d.date ?? "", d.title, d.trade ?? "", d.notes, d.cost ?? 0])])}
          >
            <Download aria-hidden="true" className="size-3.5" /> Download report
          </button>
        }
      />
      {done.length > 1 ? (
        <div className="mt-4">
          <FilterBar label="Filter previous maintenance" shown={shown.length} total={done.length} onClear={filtered ? clear : undefined}>
            <SearchBox label="Search previous maintenance" placeholder="Search finished repairs" value={query} onChange={setQuery} />
            <FilterSelect label="Trade" icon={HardHat} value={trade} any={ANY_TRADE} options={[...new Set(done.map((d) => d.trade || "Other"))]} optionIcon={(o) => iconOf(o, HardHat)} onChange={setTrade} />
            <SortSelect value={sort} options={DONE_SORTS} onChange={setSort} />
          </FilterBar>
        </div>
      ) : null}
      {shown.length ? null : <p className="mt-4 text-sm text-muted">No finished repairs match.</p>}
      <ul className="mt-2 divide-y divide-line">
        {shown.map((d) => (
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
                <IconTile icon={iconOf(d.trade, Wrench)} size="md" />
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block text-sm font-medium">{d.title}</span>
                  <span className="block text-xs text-muted">{[d.trade, d.date ? `Finished ${formatDate(d.date)}` : ""].filter(Boolean).join(", ")}</span>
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
      {!initial ? (
        <AiFill
          example="Kitchen tap is leaking, urgent, plumber on Friday"
          onFill={(note) => {
            const n = readNote(note, "future");
            setF({ ...f, title: n.text || f.title, date: n.dates[0] ?? f.date, priority: n.priority || f.priority, trade: pickKind(note, { ...tradeWords, ...Object.fromEntries(TRADES.map((t) => [t, new RegExp(`${t}${tradeWords[t] ? `|${tradeWords[t].source}` : ""}`, "i")])) }, f.trade) });
            setError("");
          }}
        />
      ) : null}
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

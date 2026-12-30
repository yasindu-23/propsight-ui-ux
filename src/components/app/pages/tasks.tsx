"use client";

import { useState } from "react";
import { BellRing, Building2, CalendarCheck, CalendarPlus, Check, CheckCheck, CircleAlert, Clock, Flag, Layers, ListTodo, MapPin, Pencil, Plus, RotateCcw, Trash2, Undo2, X, type LucideIcon } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { Illustration } from "@/components/illustration";
import { taskCategories } from "@/content/onboarding";
import { MAIN_PROPERTY, activeRecords, allProperties, formatDate, uid, update, type AppState, type ExtraProperty, type Priority, type TaskItem } from "@/lib/app-store";
import { tidy } from "../steps/report-personal";
import { iconOf } from "@/lib/icons";
import { pickKind, readNote } from "@/lib/ai-fill";
import { btnGhost, btnGold, btnInk, btnOutline, btnSoft, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { AiFill, Badge, FilterBar, FilterSelect, IconTile, SearchBox, SortSelect, Tabs } from "../kit";
import { PageSkeleton } from "../skeletons";

export function TasksPage() {
  return (
    <AppShell title="Tasks" skeleton={<PageSkeleton />}>
      {(s) => <TasksBody s={s} />}
    </AppShell>
  );
}

/** Tasks due within this many days count as "due soon" (overdue ones too). */
const SOON_DAYS = 14;

const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
const prio = (t: TaskItem): Priority => t.priority ?? "Medium";
const ANY_PRIORITY = "All priorities";
const ANY_CATEGORY = "Any category";
const ANY_HOME = "All properties";
const SORTS = ["Due date", "Priority", "Name A to Z"] as const;

type Status = "all" | "soon" | "done";
const statusFilters: { id: Status; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All", icon: ListTodo },
  { id: "soon", label: "Due soon", icon: BellRing },
  { id: "done", label: "Done", icon: CheckCheck },
];

function isoDay(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isDueSoon(t: TaskItem, soon: string) {
  return !t.done && !!t.due && t.due <= soon;
}

/** Open tasks first (soonest due, undated last), then done ones. */
function sortTasks(list: TaskItem[]) {
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return (a.due || "9999").localeCompare(b.due || "9999");
  });
}

const setTask = (id: string, change: Partial<TaskItem>) => update((st) => ({ tasks: st.tasks.map((t) => (t.id === id ? { ...t, ...change } : t)) }));

function TasksBody({ s: state }: { s: AppState }) {
  const s = activeRecords(state);
  const [status, setStatus] = useState<Status>("all");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [where, setWhere] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<string>(SORTS[0]);
  const props = allProperties(s);
  const propOf = (x: TaskItem) => x.propertyId ?? MAIN_PROPERTY;
  const [adding, setAdding] = useState(false);
  const [lastDone, setLastDone] = useState<TaskItem | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ task: TaskItem; index: number } | null>(null);

  const today = isoDay();
  const soon = isoDay(SOON_DAYS);
  const open = s.tasks.filter((t) => !t.done);
  const dueSoon = s.tasks.filter((t) => isDueSoon(t, soon));

  const q = query.trim().toLowerCase();
  const shown = sortTasks(
    s.tasks.filter((t) => (status === "done" ? t.done : status === "soon" ? isDueSoon(t, soon) : true)).filter((t) => !category || t.category === category).filter((t) => !priority || prio(t) === priority).filter((t) => !where || propOf(t) === where).filter((t) => !q || `${t.title} ${t.category}`.toLowerCase().includes(q)),
  );
  // Open tasks stay above finished ones, whatever the order.
  if (sort === "Priority") shown.sort((a, b) => Number(a.done) - Number(b.done) || PRIORITIES.indexOf(prio(a)) - PRIORITIES.indexOf(prio(b)));
  if (sort === "Name A to Z") shown.sort((a, b) => Number(a.done) - Number(b.done) || a.title.localeCompare(b.title));
  const filtered = !!q || !!category || !!priority || !!where || status !== "all";
  const clear = () => {
    setStatus("all");
    setCategory("");
    setPriority("");
    setWhere("");
    setQuery("");
  };
  // Grouped by category, like staging (Maintenance, Insights…), in the fixed category order.
  const groups = [...taskCategories, ...new Set(shown.map((t) => t.category).filter((c) => !taskCategories.includes(c)))]
    .map((c) => ({ c, list: shown.filter((t) => t.category === c) }))
    .filter((g) => g.list.length);

  const counts: Record<Status, number> = { all: s.tasks.length, soon: dueSoon.length, done: s.tasks.length - open.length };
  const usedCategories = taskCategories.filter((c) => s.tasks.some((t) => t.category === c));

  const markDone = (t: TaskItem) => {
    setTask(t.id, { done: true });
    setLastDeleted(null);
    setLastDone(t);
  };

  const remove = (t: TaskItem) => {
    const index = state.tasks.findIndex((x) => x.id === t.id);
    update((st) => ({ tasks: st.tasks.filter((x) => x.id !== t.id) }));
    setLastDone(null);
    setLastDeleted({ task: t, index });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-body">{open.length ? `${open.length} open, ${dueSoon.length ? `${dueSoon.length} due in the next ${SOON_DAYS} days` : "nothing due soon"}` : "No open tasks."}</p>
        {!adding ? (
          <button type="button" className={btnGold("md")} onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-4" /> Add task
          </button>
        ) : null}
      </div>

      {adding ? (
        <TaskForm
          heading="New task"
          submitLabel="Add task"
          gold
          properties={props}
          defaultProperty={where || s.activePropertyId}
          onCancel={() => setAdding(false)}
          onSave={(v) => {
            update((st) => ({ tasks: [...st.tasks, { id: uid(), done: false, ...v }] }));
            setAdding(false);
          }}
        />
      ) : null}

      <div aria-live="polite">
        {lastDone ? (
          <Notice onClose={() => setLastDone(null)}>
            <span className="min-w-0 flex-1">
              Marked done: <strong className="text-ink">{lastDone.title}</strong>
            </span>
            <button
              type="button"
              className={btnOutline("sm")}
              onClick={() => {
                setTask(lastDone.id, { done: false });
                setLastDone(null);
              }}
            >
              <Undo2 aria-hidden="true" className="size-4" /> Undo
            </button>
          </Notice>
        ) : null}
        {lastDeleted ? (
          <Notice onClose={() => setLastDeleted(null)}>
            <span className="min-w-0 flex-1">
              Deleted: <strong className="text-ink">{lastDeleted.task.title}</strong>
            </span>
            <button
              type="button"
              className={btnOutline("sm")}
              onClick={() => {
                const { task, index } = lastDeleted;
                update((st) => {
                  const tasks = [...st.tasks];
                  tasks.splice(Math.min(index, tasks.length), 0, task);
                  return { tasks };
                });
                setLastDeleted(null);
              }}
            >
              <Undo2 aria-hidden="true" className="size-4" /> Undo
            </button>
          </Notice>
        ) : null}
      </div>

      {s.tasks.length ? (
        <div className="space-y-3">
          <Tabs label="Show tasks" value={status} onChange={setStatus} options={statusFilters.map((f) => ({ ...f, count: counts[f.id] }))} />
          <FilterBar label="Filter tasks" shown={shown.length} total={s.tasks.length} onClear={filtered ? clear : undefined}>
            <SearchBox label="Search tasks" placeholder="Search tasks" value={query} onChange={setQuery} />
            <FilterSelect label="Priority" icon={Flag} value={priority || ANY_PRIORITY} any={ANY_PRIORITY} options={PRIORITIES} onChange={(v) => setPriority(v === ANY_PRIORITY ? "" : (v as Priority))} />
            {usedCategories.length > 1 ? (
              <FilterSelect label="Category" icon={Layers} value={category || ANY_CATEGORY} any={ANY_CATEGORY} options={usedCategories} optionIcon={(o) => iconOf(o)} onChange={(v) => setCategory(v === ANY_CATEGORY ? "" : v)} />
            ) : null}
            {props.length > 1 ? (
              <FilterSelect
                label="Property"
                icon={Building2}
                value={where ? tidy(props.find((x) => x.id === where)?.street ?? "") : ANY_HOME}
                any={ANY_HOME}
                options={props.map((x) => tidy(x.street))}
                onChange={(v) => setWhere(props.find((x) => tidy(x.street) === v)?.id ?? "")}
              />
            ) : null}
            <SortSelect value={sort} options={SORTS} onChange={setSort} />
          </FilterBar>
        </div>
      ) : null}

      {!s.tasks.length ? (
        <EmptyState adding={adding} onAdd={() => setAdding(true)} />
      ) : shown.length ? (
        <div className="space-y-4">
          {groups.map(({ c, list }) => {
            return (
              <section key={c} className={panel} aria-label={c}>
                <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                  <IconTile icon={iconOf(c)} />
                  <h2 className="flex-1 text-lg font-medium">{c}</h2>
                  <span className="text-xs text-muted">
                    {list.length} {list.length === 1 ? "item" : "items"}
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {list.map((t) => (
                    <TaskRow key={t.id} t={t} street={props.length > 1 ? tidy(props.find((x) => x.id === propOf(t))?.street ?? "") : ""} today={today} soon={soon} onDone={() => markDone(t)} onDelete={() => remove(t)} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className={cn(panel, "px-5 py-10 text-center")}>
          <p className="text-sm text-muted">{status === "done" ? "No finished tasks here yet." : status === "soon" ? `Nothing due in the next ${SOON_DAYS} days.` : "No tasks match these filters."}</p>
          <button
            type="button"
            className={cn(btnOutline("sm"), "mt-3")}
            onClick={clear}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" /> Show all tasks
          </button>
        </div>
      )}
    </div>
  );
}

function Notice({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius)] border border-line bg-card px-4 py-2.5 text-sm text-muted">
      {children}
      <button type="button" aria-label="Dismiss" className={cn("flex size-8 items-center justify-center rounded-full text-muted hover:bg-white hover:text-ink", focusRing)} onClick={onClose}>
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

function EmptyState({ adding, onAdd }: { adding: boolean; onAdd: () => void }) {
  return (
    <div className={cn(panel, "grid items-center gap-8 p-8 sm:p-10 md:grid-cols-[1fr_220px]")}>
      <div>
        <h2 className="text-2xl font-medium">No tasks yet</h2>
        <p className="mt-2 text-sm text-muted">Add jobs like a gutter clean, a lease renewal or a rates payment. Give them a due date and they show on your dashboard when they need you.</p>
        {!adding ? (
          <button type="button" className={cn(btnOutline("md"), "mt-5")} onClick={onAdd}>
            <Plus aria-hidden="true" className="size-4" /> Add your first task
          </button>
        ) : null}
      </div>
      <Illustration name="feature-tasks" className="max-w-[220px]" sizes="220px" />
    </div>
  );
}

type TaskValues = { title: string; category: string; due: string; priority: Priority; propertyId?: string };

const taskWords: Record<string, RegExp> = {
  Compliance: /smoke|safety check|compliance|certificate|pool/i,
  Lease: /lease|tenant|rent review|renewal/i,
  Financials: /insurance|tax|bill|invoice|accountant|loan|budget/i,
  Maintenance: /fix|repair|clean|gutter|leak|paint|plumb|electric|garden/i,
};

function TaskForm({
  heading,
  submitLabel,
  initial,
  gold,
  properties = [],
  defaultProperty,
  onSave,
  onCancel,
}: {
  properties?: ExtraProperty[];
  defaultProperty?: string;
  heading: string;
  submitLabel: string;
  initial?: TaskValues;
  gold?: boolean;
  onSave: (v: TaskValues) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? taskCategories[0]);
  const [due, setDue] = useState(initial?.due ?? "");
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "Medium");
  const [propertyId, setPropertyId] = useState(
    properties.some((x) => x.id === defaultProperty) ? defaultProperty! : (properties[0]?.id ?? MAIN_PROPERTY),
  );
  const [error, setError] = useState("");

  return (
    <form
      aria-label={heading}
      className={cn(!initial && panel, "p-5")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) {
          setError("Give the task a short name.");
          return;
        }
        onSave({ title: title.trim(), category, due, priority, ...(properties.length ? { propertyId } : {}) });
      }}
    >
      {!initial ? <h2 className="mb-4 text-xl font-medium">{heading}</h2> : null}
      {!initial ? (
        <div className="mb-4">
          <AiFill
            example="Clean the gutters by Friday, urgent"
            onFill={(note) => {
              const n = readNote(note, "future");
              if (n.text) setTitle(n.text);
              if (n.dates[0]) setDue(n.dates[0]);
              if (n.priority) setPriority(n.priority);
              setCategory(pickKind(note, taskWords, category));
              setError("");
            }}
          />
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <TextField
          label="Task"
          value={title}
          placeholder="e.g. Get a quote for gutter cleaning"
          autoFocus
          error={error}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError("");
          }}
        />
        <SelectField label="Category" value={category} onChange={setCategory} options={taskCategories} />
        {properties.length > 1 ? (
          <SelectField
            label="Property"
            value={tidy(properties.find((x) => x.id === propertyId)?.street ?? "")}
            onChange={(v) => setPropertyId(properties.find((x) => tidy(x.street) === v)?.id ?? propertyId)}
            options={properties.map((x) => tidy(x.street))}
          />
        ) : null}
        <SelectField label="Priority" value={priority} onChange={(v) => setPriority(v as Priority)} options={PRIORITIES} />
        <TextField label="Due date" optional type="date" value={due} onChange={(e) => setDue(e.target.value)} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className={gold ? btnGold("md") : btnInk("md")}>
          <Check aria-hidden="true" className="size-4" /> {submitLabel}
        </button>
        <button type="button" className={btnGhost("md")} onClick={onCancel}>
          <X aria-hidden="true" className="size-4" /> Cancel
        </button>
      </div>
    </form>
  );
}

const calendars = ["Google Calendar", "Outlook"] as const;

function TaskRow({ t, street, today, soon, onDone, onDelete }: { t: TaskItem; street: string; today: string; soon: string; onDone: () => void; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [synced, setSynced] = useState<string[]>([]);

  if (editing) {
    return (
      <li className="bg-card/50">
        <TaskForm
          heading={`Edit task: ${t.title}`}
          submitLabel="Save changes"
          initial={{ title: t.title, category: t.category, due: t.due, priority: prio(t) }}
          onCancel={() => setEditing(false)}
          onSave={(v) => {
            setTask(t.id, { ...v, sample: false });
            setEditing(false);
          }}
        />
      </li>
    );
  }

  const overdue = !t.done && !!t.due && t.due < today;
  const dueSoon = !overdue && isDueSoon(t, soon);

  return (
    <li className="flex gap-3 px-5 py-4">
      <button
        type="button"
        role="checkbox"
        aria-checked={t.done}
        aria-label={t.done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
        onClick={() => (t.done ? setTask(t.id, { done: false }) : onDone())}
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
          t.done ? "border-success bg-success-soft text-success-text" : "border-rule bg-white hover:border-gold",
          focusRing,
        )}
      >
        {t.done ? <Check aria-hidden="true" className="size-3.5" strokeWidth={3} /> : null}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", t.done ? "text-muted line-through" : "text-ink")}>{t.title}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge icon={Flag} tone={prio(t) === "High" ? "danger" : prio(t) === "Medium" ? "gold" : "muted"}>
            {prio(t)}
          </Badge>
          {street ? <Badge icon={MapPin}>{street}</Badge> : null}
          {t.done ? (
            <span className="text-muted">Done</span>
          ) : t.due ? (
            overdue ? (
              <Badge tone="danger" icon={CircleAlert}>
                Overdue, was due {formatDate(t.due)}
              </Badge>
            ) : dueSoon ? (
              <Badge tone="gold" icon={Clock}>
                Due {formatDate(t.due)}
              </Badge>
            ) : (
              <span>Due {formatDate(t.due)}</span>
            )
          ) : (
            <span className="text-muted">No due date</span>
          )}
        </div>

        {confirmDelete ? (
          <div role="alertdialog" aria-label={`Delete "${t.title}"?`} className="mt-3 flex flex-wrap items-center gap-2 rounded-[var(--radius)] bg-danger-soft px-3 py-2">
            <span className="mr-1 text-sm font-semibold text-ink">Delete this task?</span>
            <button type="button" className={btnInk("sm")} onClick={onDelete} autoFocus>
              <Trash2 aria-hidden="true" className="size-3.5" /> Yes, delete
            </button>
            <button type="button" className={btnOutline("sm")} onClick={() => setConfirmDelete(false)}>
              <X aria-hidden="true" className="size-3.5" /> Cancel
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {!t.done
              ? calendars.map((c) => {
                  const added = synced.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-disabled={added || undefined}
                      className={cn(btnOutline("sm"), added && "border-transparent bg-card text-body")}
                      onClick={() => !added && setSynced((x) => [...x, c])}
                    >
                      {added ? <CalendarCheck aria-hidden="true" className="size-4" /> : <CalendarPlus aria-hidden="true" className="size-4" />}
                      {added ? `Added to ${c}` : c}
                    </button>
                  );
                })
              : null}
            {!t.done ? (
              <button type="button" className={btnSoft("sm")} onClick={onDone}>
                <Check aria-hidden="true" className="size-4" /> Mark as done<span className="sr-only">: {t.title}</span>
              </button>
            ) : null}
            <button type="button" className={btnOutline("sm")} onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" className="size-4" /> Edit<span className="sr-only">: {t.title}</span>
            </button>
            <button type="button" className={btnOutline("sm")} onClick={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden="true" className="size-4" /> Delete<span className="sr-only">: {t.title}</span>
            </button>
          </div>
        )}
        {synced.length ? (
          <p className="mt-2 text-xs text-muted" aria-live="polite">
            Demo only: nothing was sent to your calendar.
          </p>
        ) : null}
      </div>
    </li>
  );
}

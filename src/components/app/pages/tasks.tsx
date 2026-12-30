"use client";

import { useState } from "react";
import { CalendarCheck, CalendarPlus, Check, FileText, Pencil, Plus, ShieldCheck, SlidersHorizontal, Trash2, Undo2, Wallet, Wrench, X, type LucideIcon } from "lucide-react";
import { Chip, SelectField, TextField } from "@/components/app/controls";
import { Illustration } from "@/components/illustration";
import { taskCategories } from "@/content/onboarding";
import { MAIN_PROPERTY, allProperties, formatDate, uid, update, type AppState, type ExtraProperty, type Priority, type TaskItem } from "@/lib/app-store";
import { tidy } from "../steps/report-personal";
import { btnGhost, btnGold, btnInk, btnOutline, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "../app-shell";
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
const categoryIcon: Record<string, LucideIcon> = { Maintenance: Wrench, Lease: FileText, Documents: FileText, Financials: Wallet, Compliance: ShieldCheck };

type Status = "all" | "soon" | "done";
const statusFilters: { id: Status; label: string }[] = [
  { id: "all", label: "All" },
  { id: "soon", label: "Due soon" },
  { id: "done", label: "Done" },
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

function TasksBody({ s }: { s: AppState }) {
  const [status, setStatus] = useState<Status>("all");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [where, setWhere] = useState("");
  const props = allProperties(s);
  const propOf = (x: TaskItem) => x.propertyId ?? MAIN_PROPERTY;
  const [adding, setAdding] = useState(false);
  const [lastDone, setLastDone] = useState<TaskItem | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ task: TaskItem; index: number } | null>(null);

  const today = isoDay();
  const soon = isoDay(SOON_DAYS);
  const open = s.tasks.filter((t) => !t.done);
  const dueSoon = s.tasks.filter((t) => isDueSoon(t, soon));

  const shown = sortTasks(
    s.tasks.filter((t) => (status === "done" ? t.done : status === "soon" ? isDueSoon(t, soon) : true)).filter((t) => !category || t.category === category).filter((t) => !priority || prio(t) === priority).filter((t) => !where || propOf(t) === where),
  );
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
    const index = s.tasks.findIndex((x) => x.id === t.id);
    update((st) => ({ tasks: st.tasks.filter((x) => x.id !== t.id) }));
    setLastDone(null);
    setLastDeleted({ task: t, index });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-sm text-muted">
          {open.length ? (
            <>
              <strong className="text-ink">{open.length} open</strong>
              {dueSoon.length ? ` · ${dueSoon.length} due in the next ${SOON_DAYS} days` : " · nothing due soon"}
            </>
          ) : (
            "No open tasks."
          )}
        </p>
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
          <div role="group" aria-label="Show tasks" className="flex flex-wrap gap-2">
            {statusFilters.map((f) => (
              <FilterChip key={f.id} pressed={status === f.id} onClick={() => setStatus(f.id)}>
                {f.label} <span className="text-muted">{counts[f.id]}</span>
              </FilterChip>
            ))}
          </div>
          {props.length > 1 ? (
            <div role="group" aria-label="Property" className="flex flex-wrap items-center gap-2">
              <FilterChip pressed={!where} onClick={() => setWhere("")}>
                All properties
              </FilterChip>
              {props.map((pr) => (
                <FilterChip key={pr.id} pressed={where === pr.id} onClick={() => setWhere(where === pr.id ? "" : pr.id)}>
                  {tidy(pr.street)}
                </FilterChip>
              ))}
            </div>
          ) : null}
          <div role="group" aria-label="Priority" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 flex items-center gap-1.5 text-xs text-muted">
              <SlidersHorizontal aria-hidden="true" className="size-4" /> Priority
            </span>
            <FilterChip pressed={!priority} onClick={() => setPriority("")}>
              All priorities
            </FilterChip>
            {PRIORITIES.map((p) => (
              <FilterChip key={p} pressed={priority === p} onClick={() => setPriority(priority === p ? "" : p)}>
                {p}
              </FilterChip>
            ))}
          </div>
          {usedCategories.length > 1 ? (
            <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
              <FilterChip pressed={!category} onClick={() => setCategory("")}>
                Any category
              </FilterChip>
              {usedCategories.map((c) => (
                <FilterChip key={c} pressed={category === c} onClick={() => setCategory(category === c ? "" : c)}>
                  {c}
                </FilterChip>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {!s.tasks.length ? (
        <EmptyState adding={adding} onAdd={() => setAdding(true)} />
      ) : shown.length ? (
        <div className="space-y-4">
          {groups.map(({ c, list }) => {
            const Icon = categoryIcon[c] ?? FileText;
            return (
              <section key={c} className={panel} aria-label={c}>
                <div className="flex items-center gap-3 border-b border-line px-5 py-3">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-peach text-gold-text">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <h2 className="flex-1 font-display text-lg">{c}</h2>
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
            onClick={() => {
              setStatus("all");
              setCategory("");
              setPriority("");
              setWhere("");
            }}
          >
            Show all tasks
          </button>
        </div>
      )}
    </div>
  );
}

function FilterChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors sm:h-8",
        pressed ? "border-gold bg-peach text-ink" : "border-line bg-white text-body hover:border-rule",
        focusRing,
      )}
    >
      {children}
    </button>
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
        <h2 className="text-2xl">No tasks yet</h2>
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
      {!initial ? <h2 className="mb-4 text-xl">{heading}</h2> : null}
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
          {submitLabel}
        </button>
        <button type="button" className={btnGhost("md")} onClick={onCancel}>
          Cancel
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
          <Chip tone={prio(t) === "High" ? "danger" : prio(t) === "Medium" ? "gold" : "neutral"}>{prio(t)}</Chip>
          {street ? <Chip>{street}</Chip> : null}
          {t.done ? (
            <span className="text-muted">Done</span>
          ) : t.due ? (
            overdue ? (
              <Chip tone="warning">Overdue · was due {formatDate(t.due)}</Chip>
            ) : dueSoon ? (
              <Chip tone="gold">Due {formatDate(t.due)}</Chip>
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
              Yes, delete
            </button>
            <button type="button" className={btnOutline("sm")} onClick={() => setConfirmDelete(false)}>
              Cancel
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
              <button type="button" className={btnGold("sm")} onClick={onDone}>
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

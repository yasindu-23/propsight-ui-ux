import { MAIN_PROPERTY, activeRecords, formatDate, type AppState } from "./app-store";

export type Attention = { id: string; kind: "Task" | "Repair" | "Safety check"; title: string; meta: string; date: string; taskId?: string; propertyId: string };

const pid = (x: { propertyId?: string }) => x.propertyId ?? MAIN_PROPERTY;

/** A renewal needs attention from this many days before it is due. */
const RENEW_DAYS = 60;

/** Everything waiting on the user: open repairs, open tasks and safety checks that renew soon (or are overdue). */
export function attentionItems(state: AppState): Attention[] {
  const s = activeRecords(state);
  const soon = new Date(Date.now() + RENEW_DAYS * 86_400_000).toISOString().slice(0, 10);
  const items: Attention[] = [
    ...s.issues.map((i) => ({ id: i.id, kind: "Repair" as const, title: i.title, meta: i.date ? `Booked for ${formatDate(i.date)}` : "Open repair", date: i.date ?? "", propertyId: pid(i) })),
    ...s.tasks
      .filter((t) => !t.done)
      .map((t) => ({ id: t.id, kind: "Task" as const, title: t.title, meta: t.due ? `Due ${formatDate(t.due)}` : t.category, date: t.due, taskId: t.id, propertyId: pid(t) })),
    ...s.compliance
      .filter((c) => c.renews && c.renews <= soon)
      .map((c) => ({ id: c.id, kind: "Safety check" as const, title: c.title, meta: `Renews ${formatDate(c.renews)}`, date: c.renews, propertyId: pid(c) })),
  ];
  // Undated repairs first, then soonest date.
  return items.sort((a, b) => (a.date || "0000").localeCompare(b.date || "0000"));
}

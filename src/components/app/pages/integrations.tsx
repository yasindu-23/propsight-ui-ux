"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarCheck, CalendarDays, Calculator, Check, Coins, Copy, FileText, HardDrive, House, LayoutGrid, Link2, Mail, Plug, Receipt, RotateCcw, Unplug, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/app/brand-marks";
import { integrations } from "@/content/onboarding";
import { update, type AppState } from "@/lib/app-store";
import { btnOutline, cn, focusRing, panel } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { FilterBar, FilterSelect, IconTile, SearchBox, SectionTitle, Tabs } from "../kit";
import { PageSkeleton } from "../skeletons";

export function Integrations() {
  return (
    <AppShell title="Integrations" skeleton={<PageSkeleton />}>
      {(s) => <IntegrationsBody s={s} />}
    </AppShell>
  );
}

const groups = [
  { kind: "Email", title: "Email", text: "Receipts and invoices in your inbox are filed for you." },
  { kind: "Accounting", title: "Accounting", text: "Income and expenses sync with your books." },
  { kind: "Calendar", title: "Calendar", text: "Renewals and tasks show up in your calendar." },
  { kind: "Storage", title: "Storage", text: "A copy of every document is kept in your cloud drive." },
] as const;

const groupIcon: Record<string, LucideIcon> = { Email: Mail, Accounting: Calculator, Calendar: CalendarDays, Storage: HardDrive };
type Kind = "all" | (typeof groups)[number]["kind"];
const ANY_STATE = "Any status";

const doesText: Record<string, string> = {
  Email: "Files your receipts",
  Accounting: "Syncs your books",
  Calendar: "Adds your renewals",
  Storage: "Backs up documents",
};

const record: Record<string, React.ReactNode> = {
  Email: <Receipt aria-hidden="true" className="size-3.5" />,
  Accounting: <Coins aria-hidden="true" className="size-3.5" />,
  Calendar: <CalendarCheck aria-hidden="true" className="size-3.5" />,
  Storage: <FileText aria-hidden="true" className="size-3.5" />,
};

function IntegrationsBody({ s }: { s: AppState }) {
  const [pending, setPending] = useState<string | null>(null);
  // Only the app that just connected plays the tick animation.
  const [fresh, setFresh] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  function connect(id: string) {
    setPending(id);
    const wait = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 1400;
    timer.current = window.setTimeout(() => {
      update((st) => ({ connected: st.connected.includes(id) ? st.connected : [...st.connected, id] }));
      setFresh(id);
      setPending(null);
    }, wait);
  }

  function disconnect(id: string) {
    update((st) => ({ connected: st.connected.filter((x) => x !== id) }));
    if (fresh === id) setFresh(null);
  }

  const connected = integrations.filter((i) => s.connected.includes(i.id));
  const [kind, setKind] = useState<Kind>("all");
  const [state, setState] = useState(ANY_STATE);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = integrations.filter((i) => (kind === "all" || i.kind === kind) && (state === ANY_STATE || s.connected.includes(i.id) === (state === "Connected")) && (!q || `${i.id} ${i.kind}`.toLowerCase().includes(q)));
  const filtered = !!q || state !== ANY_STATE || kind !== "all";
  const clear = () => {
    setKind("all");
    setState(ANY_STATE);
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <p className="text-xs text-muted">Demo: no real account is linked.</p>

      <section aria-labelledby="yours-h" className={cn(panel, "p-5 sm:p-6")}>
        <SectionTitle
          icon={Link2}
          id="yours-h"
          title="Your connections"
          right={
            <p className="text-xs text-muted">
              {connected.length} of {integrations.length} connected
            </p>
          }
        />
        {connected.length ? (
          <ul className="mt-4 divide-y divide-line">
            {connected.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-card [&_svg]:size-6">
                  <BrandMark name={i.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{i.id}</span>
                  <span className="block truncate text-xs text-muted">{doesText[i.kind]}</span>
                </span>
                <span className="hidden items-center gap-1 text-sm text-gold-text sm:flex">
                  <Check aria-hidden="true" className="size-4" strokeWidth={3} /> Connected
                </span>
                <button type="button" className={cn(btnOutline("sm"), "h-9")} onClick={() => disconnect(i.id)}>
                  <Unplug aria-hidden="true" className="size-3.5" /> Disconnect<span className="sr-only"> {i.id}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">No connections yet. Pick an app below to start.</p>
        )}
      </section>

      <div className="space-y-3">
        <Tabs
          label="Kind of app"
          value={kind}
          onChange={setKind}
          options={[{ id: "all" as Kind, label: "All", icon: LayoutGrid, count: integrations.length }, ...groups.map((g) => ({ id: g.kind as Kind, label: g.title, icon: groupIcon[g.kind], count: integrations.filter((i) => i.kind === g.kind).length }))]}
        />
        <FilterBar label="Filter apps" shown={shown.length} total={integrations.length} onClear={filtered ? clear : undefined}>
          <SearchBox label="Search apps" placeholder="Search apps" value={query} onChange={setQuery} />
          <FilterSelect label="Status" icon={Link2} value={state} any={ANY_STATE} options={["Connected", "Not connected"]} onChange={setState} />
        </FilterBar>
      </div>
      {shown.length ? null : (
        <div className={cn(panel, "px-5 py-10 text-center")}>
          <p className="text-sm text-muted">No apps match these filters.</p>
          <button type="button" className={cn(btnOutline("sm"), "mt-3")} onClick={clear}>
            <RotateCcw aria-hidden="true" className="size-3.5" /> Clear filters
          </button>
        </div>
      )}

      {groups.map((g) => {
        const apps = shown.filter((i) => i.kind === g.kind);
        if (!apps.length) return null;
        return (
          <section key={g.kind} aria-labelledby={`kind-${g.kind}`}>
            <div className="flex items-center gap-3">
              <IconTile icon={groupIcon[g.kind]} />
              <div>
                <h2 id={`kind-${g.kind}`} className="text-lg font-medium leading-tight">
                  {g.title}
                </h2>
                <p className="text-[13px] text-muted">{g.text}</p>
              </div>
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {apps.map((i) => {
                const on = s.connected.includes(i.id);
                const busy = pending === i.id;
                const justNow = on && fresh === i.id;
                return (
                  <li
                    key={i.id}
                    className={cn(
                      "flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-300",
                      on ? "border-transparent bg-peach" : "border-line bg-white",
                      justNow && "ps-conn-done",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-white [&_svg]:size-6">
                        <BrandMark name={i.id} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-ink">{i.id}</span>
                        <span className="block truncate text-xs text-muted">{busy ? "Linking to your property…" : doesText[i.kind]}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {on ? (
                        <>
                          <span className="flex h-9 items-center gap-1 text-sm text-gold-text">
                            <Check aria-hidden="true" className={cn("size-4", justNow && "ps-tick-in")} strokeWidth={3} /> Connected
                          </span>
                          <button
                            type="button"
                            className={cn("inline-flex items-center gap-1 text-xs text-muted underline-offset-4 hover:text-ink hover:underline", focusRing)}
                            onClick={() => disconnect(i.id)}
                          >
                            <Unplug aria-hidden="true" className="size-3.5" /> Disconnect<span className="sr-only"> {i.id}</span>
                          </button>
                        </>
                      ) : busy ? (
                        <div role="status" className="flex h-9 w-full items-center gap-2">
                          <span className="sr-only">Connecting {i.id}</span>
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-gold" />
                          <span aria-hidden="true" className="relative h-full min-w-0 flex-1">
                            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-line" />
                            <span className="ps-conn-link absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-gold" />
                            <span className="ps-conn-carry absolute inset-0">
                              <span className="absolute left-0 top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-gold-text">
                                {record[i.kind]}
                              </span>
                            </span>
                          </span>
                          <span aria-hidden="true" className="ps-conn-land flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)] bg-card text-ink">
                            <House className="size-4" />
                          </span>
                        </div>
                      ) : (
                        <button type="button" className={cn(btnOutline("sm"), "h-9 px-3")} disabled={pending !== null} onClick={() => connect(i.id)}>
                          <Plug aria-hidden="true" className="size-3.5" /> Connect<span className="sr-only"> {i.id}</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <ForwardReceipts s={s} />
    </div>
  );
}

/** A made-up, stable address built from the sign-in email. Demo only. */
function forwardAddress(email: string) {
  const local = (email.split("@")[0] || "you").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || "you";
  let hash = 0;
  for (const ch of email) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `${local}.${hash.toString(36).slice(0, 4)}@receipts.propsights.io`;
}

function ForwardReceipts({ s }: { s: AppState }) {
  const address = forwardAddress(s.session?.email ?? "");
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }

  return (
    <section aria-labelledby="fwd-h" className={cn(panel, "p-5 sm:p-6")}>
      <div className="flex items-start gap-3.5">
        <IconTile icon={Mail} size="md" />
        <div className="min-w-0">
          <h2 id="fwd-h" className="text-lg font-medium">
            Forward receipts by email
          </h2>
          <p className="mt-1 max-w-[65ch] text-sm text-muted">
            No inbox to connect? Forward any receipt or invoice to this address and it lands in your documents, ready to check.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="fwd-address" className="sr-only">
          Your forwarding address
        </label>
        <input
          id="fwd-address"
          readOnly
          value={address}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 w-full min-w-0 flex-1 rounded-[var(--radius)] border border-line bg-card px-3.5 font-mono text-sm text-ink focus-visible:border-rule focus-visible:outline-none"
        />
        <button type="button" className={cn(btnOutline("md"), "shrink-0")} onClick={copy}>
          {copied === "yes" ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : <Copy aria-hidden="true" className="size-4" />}
          {copied === "yes" ? "Copied" : "Copy address"}
        </button>
      </div>
      <p role="status" className="mt-2 text-xs text-muted">
        {copied === "no"
          ? "Your browser blocked copying. Select the address and copy it yourself."
          : "Demo address: emails sent here are not received."}
      </p>
    </section>
  );
}

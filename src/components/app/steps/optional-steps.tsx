"use client";

import { useState } from "react";
import { BarChart3, CalendarCheck, Check, Coins, FileText, House, ImageIcon, Link2, Lock, Receipt, Send, ShieldCheck, Trash2, TrendingUp, Trees, Upload, Users } from "lucide-react";
import { BrandMark } from "@/components/app/brand-marks";
import { Chip, Dropdown, Switch, TextField } from "@/components/app/controls";
import { useWizard, WizardShell } from "@/components/app/wizard-shell";
import { Spinner } from "@/components/forms/field";
import { Illustration } from "@/components/illustration";
import {
  documentKinds,
  frequencies,
  guessKind,
  integrations,
  topics,
} from "@/content/onboarding";
import {
  uid,
  update,
  type AppState,
  type DocItem,
  type PhotoItem,
} from "@/lib/app-store";
import { btnOutline, cn, focusRing, label as labelCls, panel } from "@/lib/ui";
import { shrinkImage } from "./required-steps";

/* ---------- 5. Invite your accountant ---------- */

export function StepAccountant({ s }: { s: AppState }) {
  const { next } = useWizard(5);
  const [a, setA] = useState(s.accountant);
  const [busy, setBusy] = useState(false);
  /** True right after a send in this visit: the success card pops in instead of just appearing. */
  const [justSent, setJustSent] = useState(false);
  const [error, setError] = useState("");
  const emailOk = /^\S+@\S+\.\S+$/.test(a.email.trim());

  const set = (k: "name" | "email" | "firm", v: string) => {
    setA((x) => ({ ...x, [k]: v, invited: k === "email" && v !== s.accountant.email ? false : x.invited }));
    setError("");
  };

  // One clear main action: "Send invite". Not now? The Add later button sits beside it.
  function onContinue() {
    if (a.invited) return next();
    if (!a.name.trim() && !a.email.trim()) return setError("Add their name and email, or press Add later.");
    if (!a.name.trim()) return setError("Add your accountant's name.");
    if (!emailOk) return setError("Check their email address.");
    setBusy(true);
    // The send animation plays once (reports travel from the property to the accountant), then the success card.
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 600 : 5400;
    setTimeout(() => {
      const sent = { ...a, name: a.name.trim(), email: a.email.trim(), firm: a.firm.trim(), invited: true };
      update({ accountant: sent });
      setA(sent);
      setJustSent(true);
      setBusy(false);
    }, ms);
  }

  // Start over: clears the invite (and this step's tick) so a different person can be invited.
  function resetInvite() {
    const empty = { name: "", email: "", firm: "", invited: false };
    update((st) => ({
      accountant: empty,
      completed: st.completed.filter((x) => x !== 5),
      skipped: st.skipped.filter((x) => x !== 5),
    }));
    setA(empty);
    setJustSent(false);
    setError("");
  }

  return (
    <WizardShell
      n={5}
      busy={busy}
      error={error}
      onContinue={onContinue}
      continueLabel={busy ? "Sending…" : a.invited ? undefined : "Send invite"}
    >
      {busy ? (
        <SendingInvite property={s.property?.street || "Your property"} to={a.name.trim()} />
      ) : a.invited ? (
        <div className={cn("rounded-[var(--radius)] border border-line bg-white p-5", justSent && "ps-step-in")}>
          <div className="flex items-start gap-3">
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-gold text-ink", justSent && "ps-done-pop")}>
              <Check aria-hidden="true" className={cn("size-5", justSent && "ps-tick-in")} strokeWidth={3} />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-ink">Invite sent to {a.name}</p>
              <p className="mt-0.5 text-sm text-muted">
                {a.email}
                {a.firm ? ` · ${a.firm}` : ""}. They accept it from the email.
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-xs text-muted">
                <Lock aria-hidden="true" className="size-3.5" />
                View only. They can see reports and receipts, not change them.
              </p>
            </div>
          </div>
          <button type="button" onClick={resetInvite} className={cn("mt-4 text-sm font-semibold text-ink underline underline-offset-4", focusRing)}>
            Invite someone else
          </button>
        </div>
      ) : (
        // Owner: one panel holds a big picture and the benefits together; the two inputs sit at the bottom.
        // The whole step stays on one screen with no scrolling.
        <div className="space-y-5">
          <div className="grid items-center gap-4 rounded-[var(--radius)] bg-card p-4 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-8 sm:px-6">
            <Illustration name="accountant" className="mx-auto max-w-[120px] sm:max-w-none" sizes="(min-width: 640px) 190px, 120px" />
            <ul className="space-y-3">
              {[
                { icon: <Send aria-hidden="true" className="size-4" />, t: "No more emailing files", d: "They open your receipts and reports here." },
                { icon: <CalendarCheck aria-hidden="true" className="size-4" />, t: "Tax time, sorted", d: "The whole year in one place." },
                { icon: <ShieldCheck aria-hidden="true" className="size-4" />, t: "Safe, view only", d: "They can’t change anything. Remove them anytime." },
              ].map((x) => (
                <li key={x.t} className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold text-white">{x.icon}</span>
                  <span>
                    <span className="block text-[15px] font-semibold leading-tight text-ink">{x.t}</span>
                    <span className="block text-sm text-muted">{x.d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Accountant name" placeholder="e.g. Sam Lee" value={a.name} onChange={(e) => set("name", e.target.value)} autoComplete="off" />
            <TextField label="Accountant email" type="email" spellCheck={false} placeholder="sam@firm.com.au" value={a.email} onChange={(e) => set("email", e.target.value)} autoComplete="off" />
          </div>
        </div>
      )}
    </WizardShell>
  );
}

/**
 * Plays while the invite sends (about 4.2s of motion, then the finished scene holds), as one calm story
 * of what Propsights does:
 * 1. a gold line draws from your property to your accountant (you're connected),
 * 2. your tax report, receipts and reports drift along it in soft arcs and drop in to them,
 * 3. the accountant (an illustrated person, not initials) lifts gently and gets a tick,
 *    with a "Connected · view only" tag,
 * 4. the caption turns into the payoff: tax time just got easier.
 * Only transform and opacity move. With reduced motion the finished state shows at once.
 */
function SendingInvite({ property, to }: { property: string; to: string }) {
  const first = to.split(" ")[0] || "your accountant";
  const papers = [
    { icon: <FileText aria-hidden="true" className="size-4" />, label: "Tax report" },
    { icon: <Receipt aria-hidden="true" className="size-4" />, label: "Receipts" },
    { icon: <BarChart3 aria-hidden="true" className="size-4" />, label: "Reports" },
  ];
  return (
    <div role="status" className="ps-step-in rounded-[var(--radius)] bg-card px-4 pb-6 pt-7 sm:px-10">
      {/* Row 1: the pictures and the link, centred on one line. Row 2: their names. */}
      <div className="grid grid-cols-[80px_minmax(0,1fr)_96px] items-center gap-x-3 gap-y-2 sm:grid-cols-[112px_minmax(0,1fr)_120px] sm:gap-x-5">
        {/* You: the property */}
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white text-ink">
          <House aria-hidden="true" className="size-7" />
        </span>

        {/* The link between you, and the papers travelling along it */}
        <div className="relative h-16 min-w-0">
          <div className="absolute inset-0 overflow-hidden">
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-line" />
            <span aria-hidden="true" className="ps-send-link absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-gold" />
            {papers.map((p, i) => (
              <span key={p.label} className="ps-send-x absolute inset-0" style={{ animationDelay: `${1100 + i * 420}ms` }}>
                <span className="ps-send-y absolute inset-0" style={{ animationDelay: `${1100 + i * 420}ms` }}>
                  <span className="absolute right-full top-1/2 flex -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink">
                    <span className="text-gold-text">{p.icon}</span>
                    <span className="hidden sm:inline">{p.label}</span>
                  </span>
                </span>
              </span>
            ))}
          </div>
          <span className="ps-send-pill absolute left-1/2 top-full flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink">
            <Link2 aria-hidden="true" className="size-3.5 text-gold-text" />
            Connected · view only
          </span>
        </div>

        {/* Your accountant, as a person: lifts as the papers land, then the tick (no circle behind, owner) */}
        <div className="relative mx-auto flex h-[118px] w-full items-end justify-center sm:h-[134px]">
          <span className="ps-send-figure relative block w-[88px] sm:w-[104px]">
            <Illustration name="accountant" sizes="104px" />
          </span>
          <span className="ps-send-tick absolute right-0 top-3 flex size-7 items-center justify-center rounded-full border-2 border-card bg-gold text-white">
            <Check aria-hidden="true" className="size-4" strokeWidth={3} />
          </span>
        </div>

        <span className="line-clamp-2 text-center text-xs text-muted">{property}</span>
        <span />
        <span className="line-clamp-2 text-center text-xs font-semibold text-ink">{to || "Your accountant"}</span>
      </div>

      {/* The caption turns from what is happening into the payoff */}
      <div className="relative mt-6 h-6 text-center text-[15px]">
        <p className="ps-send-cap-a absolute inset-x-0 text-ink">Sharing your reports with {first}…</p>
        <p className="ps-send-cap-b absolute inset-x-0 font-semibold text-ink">
          {first === "your accountant" ? "Your accountant is" : `${first} is`} connected. Tax time just got easier.
        </p>
      </div>
    </div>
  );
}

/* ---------- 6. Add to your property ---------- */

// Owner: only photos and documents here, photos first. Safety checks, tasks and repairs live in the app.
type Tab = "photos" | "documents";

export function StepAddToProperty({ s }: { s: AppState }) {
  const { next } = useWizard(6);
  const [tab, setTab] = useState<Tab>("photos");
  const [docs, setDocs] = useState<DocItem[]>(s.documents);
  const [photos, setPhotos] = useState<PhotoItem[]>(s.photos);
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  function onContinue() {
    update({ documents: docs, photos });
    next();
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "photos", label: "Photos", icon: <ImageIcon aria-hidden="true" className="size-4" />, count: photos.length },
    { id: "documents", label: "Documents", icon: <FileText aria-hidden="true" className="size-4" />, count: docs.length },
  ];

  return (
    <WizardShell n={6} onContinue={onContinue}>
      <div role="tablist" aria-label="What to add" className="flex flex-wrap gap-1 rounded-[var(--radius)] border border-line bg-card p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "ps-press flex shrink-0 items-center gap-2 rounded-[var(--radius)] px-3 py-2 text-sm font-semibold",
              focusRing,
              tab === t.id ? "bg-white text-ink ring-1 ring-line" : "text-muted hover:text-ink",
            )}
          >
            {t.icon}
            {t.label}
            {t.count ? <span className="rounded-full bg-gold px-1.5 text-xs leading-5 text-white">{t.count}</span> : null}
          </button>
        ))}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
        {tab === "photos" ? (
          <div className="space-y-4">
            <DropZone
              title="Upload photos"
              fill={!photos.length}
              text="JPG, PNG, WebP or HEIC (iPhone photos)."
              accept="image/jpeg,image/png,image/webp,image/heic,.heic"
              busy={loadingPhotos}
              onFiles={async (files) => {
                setLoadingPhotos(true);
                const added = await Promise.all(files.map(async (f) => ({ id: uid(), name: f.name, src: await shrinkImage(f, 480) })));
                setPhotos((l) => [...l, ...added]);
                setLoadingPhotos(false);
              }}
            />
            {photos.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => (
                  <li key={p.id} className="group relative overflow-hidden rounded-[var(--radius)] border border-line bg-card">
                    {p.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.src} alt={p.name} className="aspect-[4/3] w-full object-cover" />
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center text-muted">
                        <ImageIcon aria-hidden="true" className="size-8" />
                      </div>
                    )}
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className="min-w-0 flex-1 truncate text-xs text-muted">{p.name}</span>
                      <RemoveButton label={`Remove ${p.name}`} onClick={() => setPhotos((l) => l.filter((x) => x.id !== p.id))} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {tab === "documents" ? (
          <div className="space-y-4">
            <DropZone
              title="Upload documents"
              fill={!docs.length}
              text="Lease, insurance, rates notices, receipts. PDF, Word, JPG, PNG or HEIC."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic"
              onFiles={(files) => setDocs((l) => [...l, ...files.map((f) => ({ id: uid(), name: f.name, size: f.size, kind: guessKind(f.name) }))])}
            />
            {docs.length ? (
              <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                {docs.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-gold text-white">
                      <FileText aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{d.name}</span>
                      <span className="text-xs text-muted">{Math.max(1, Math.round(d.size / 1024))} KB</span>
                    </span>
                    <div className="w-full sm:w-48">
                      <Dropdown
                        compact
                        hideLabel
                        label={`Document type for ${d.name}`}
                        value={d.kind}
                        options={documentKinds}
                        onChange={(v) => setDocs((l) => l.map((x) => (x.id === d.id ? { ...x, kind: v || x.kind } : x)))}
                      />
                    </div>
                    <RemoveButton label={`Remove ${d.name}`} onClick={() => setDocs((l) => l.filter((x) => x.id !== d.id))} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </WizardShell>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={cn("flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] text-muted hover:bg-danger-soft hover:text-danger", focusRing)}>
      <Trash2 aria-hidden="true" className="size-4" />
    </button>
  );
}

/** fill: with nothing uploaded yet, the drop area fills the free space on the screen (owner). */
function DropZone({ title, text, accept, onFiles, busy, fill }: { title: string; text: string; accept: string; onFiles: (f: File[]) => void; busy?: boolean; fill?: boolean }) {
  const [over, setOver] = useState(false);
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius)] border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-gold",
        fill && "min-h-[max(220px,calc(100dvh-348px))]",
        over ? "border-rule bg-peach/40" : "border-rule bg-card hover:border-rule",
      )}
    >
      {busy ? <Spinner /> : <Upload aria-hidden="true" className={cn("text-gold", fill ? "size-8" : "size-6")} />}
      <span className="text-[15px] font-semibold">
        {title} <span className="font-normal text-muted">or drag them here</span>
      </span>
      <span className="text-sm text-muted">{text}</span>
      <input
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
    </label>
  );
}

/* ---------- 8. Turn on area intelligence ---------- */

const topicIcons: Record<string, React.ReactNode> = {
  market: <TrendingUp aria-hidden="true" className="size-4" />,
  reports: <BarChart3 aria-hidden="true" className="size-4" />,
  invest: <Coins aria-hidden="true" className="size-4" />,
  people: <Users aria-hidden="true" className="size-4" />,
  environment: <Trees aria-hidden="true" className="size-4" />,
};

/** "a", "a and b", "a, b and c" */
const listText = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const titleCase = (t: string) => t.replace(/\b\w/g, (c) => c.toUpperCase());

export function StepIntelligence({ s }: { s: AppState }) {
  const { next } = useWizard(8);
  // Only Monthly and Quarterly are offered (owner); an older Weekly choice becomes Monthly.
  const [intel, setIntel] = useState(() => ({
    ...s.intelligence,
    frequency: frequencies.some((f) => f.id === s.intelligence.frequency) ? s.intelligence.frequency : "Monthly",
  }));
  const suburb = s.property?.suburb ? titleCase(s.property.suburb) : "your suburb";
  const chosen = topics.filter((t) => intel.topics.includes(t.id)).map((t) => t.short.toLowerCase());

  return (
    <WizardShell
      n={8}
      onContinue={() => {
        update({ intelligence: intel });
        next();
      }}
    >
      {/* Owner: keep it un-confusing. One switch first; the choices only appear once it is on,
          as short pills and one row of buttons, so the whole step fits one screen. */}
      <div className={cn(panel, "p-5")}>
        <Switch
          label={`Watch ${suburb} for me`}
          // When on, this line says exactly what they will get, so the choices below never feel abstract.
          text={
            !intel.on
              ? "A short summary of what changed near your property."
              : chosen.length
                ? `${intel.frequency === "Quarterly" ? "A report every three months" : "One update a month"} on ${listText(chosen)}.`
                : "Pick at least one topic below."
          }
          checked={intel.on}
          onChange={(on) =>
            // Turning it on ticks the popular topics for real; off means nothing is ticked (no ghost ticks).
            setIntel((x) => ({ ...x, on, topics: on && !x.topics.length ? topics.filter((t) => t.popular).map((t) => t.id) : x.topics }))
          }
        />
      </div>

      {intel.on ? (
        <div className="ps-step-in mt-6 space-y-6">
          <div>
            <p className={labelCls} id="freq-label">
              How often?
            </p>
            <div role="radiogroup" aria-labelledby="freq-label" className="grid grid-cols-2 gap-1 rounded-[var(--radius)] border border-line bg-card p-1">
              {frequencies.map((f) => {
                const on = intel.frequency === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setIntel((x) => ({ ...x, frequency: f.id }))}
                    className={cn(
                      "ps-press flex h-10 items-center justify-center gap-1.5 rounded-[var(--radius)] text-[15px] transition-colors",
                      focusRing,
                      on ? "bg-gold text-ink" : "text-muted hover:text-ink",
                    )}
                  >
                    {f.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Owner: topics sit last, each with a one-line detail so nobody has to guess what it means.
              The step may scroll for this. Cards keep a fixed size: the tick space is always reserved. */}
          <fieldset>
            <legend className={labelCls}>What should we watch?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {topics.map((t) => {
                const on = intel.topics.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setIntel((x) => ({ ...x, topics: on ? x.topics.filter((i) => i !== t.id) : [...x.topics, t.id] }))}
                    className={cn(
                      "ps-press flex h-full items-start gap-3 rounded-[var(--radius)] border p-4 text-left transition-colors",
                      focusRing,
                      on ? "border-transparent bg-peach" : "border-line bg-white hover:border-rule",
                    )}
                  >
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] transition-colors", on ? "bg-gold text-white" : "bg-card text-ink")}>
                      {topicIcons[t.id]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] text-ink">{t.short}</span>
                      <span className="block text-sm text-muted">{t.text}</span>
                    </span>
                    <Check aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0 text-gold-text transition-opacity", on ? "opacity-100" : "opacity-0")} strokeWidth={3} />
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      ) : null}
    </WizardShell>
  );
}

/* ---------- 9. See AI in action: see ./ai-report.tsx ---------- */

/* ---------- 7. Connect your apps ---------- */

/*
 * Owner: keep this step simple so nobody is confused, and give every app its own Connect button.
 * One card per app: logo, name, what it does in a few words, Connect. No extras on this step.
 */
const connectText: Record<string, string> = {
  Email: "Files your receipts and invoices",
  Accounting: "Syncs income and expenses with your books",
  Calendar: "Adds renewals and tasks to your calendar",
  Storage: "Keeps a copy of every document",
};

export function StepConnect({ s }: { s: AppState }) {
  const { next } = useWizard(7);
  const [connected, setConnected] = useState<string[]>(s.connected);
  const [pending, setPending] = useState<string | null>(null);

  // Apps that fit the goals picked in step 2 go first, with a small "For you" tag (a helpful default, not a push).
  const wanted: Record<string, string[]> = {
    "Collect and organise expenses": ["Gmail", "Xero"],
    "Prepare accountant-ready reports": ["Xero", "QuickBooks"],
    "Remind me about tasks and renewals": ["Google Calendar"],
    "Keep documents in one place": ["Google Drive"],
  };
  const forYou = new Set(s.goals.flatMap((g) => wanted[g] ?? []));
  const ordered = [...integrations].sort((a, b) => Number(forYou.has(b.id)) - Number(forYou.has(a.id)));

  function connect(id: string) {
    setPending(id);
    setTimeout(() => {
      setConnected((c) => [...c, id]);
      setPending(null);
    }, 900);
  }

  return (
    <WizardShell
      n={7}
      onContinue={() => {
        update({ connected });
        next();
      }}
    >
      {/* Owner: each app is its own long, full-width card (not square) with its own Connect button.
          Connected cards get the peach fill, no orange border. */}
      <ul className="grid gap-2.5">
        {ordered.map((i) => {
          const on = connected.includes(i.id);
          return (
            <li
              key={i.id}
              className={cn(
                "flex items-center gap-3 rounded-[var(--radius)] border px-4 py-3 transition-colors",
                on ? "border-transparent bg-peach" : "border-line bg-white",
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] bg-white [&_svg]:size-6">
                <BrandMark name={i.id} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[15px] text-ink">
                  <span className="truncate">{i.id}</span>
                  {forYou.has(i.id) && !on ? <Chip tone="gold">For you</Chip> : null}
                </span>
                <span className="block truncate text-sm text-muted">{on ? "Connected" : connectText[i.kind]}</span>
              </span>
              {on ? (
                <button
                  type="button"
                  className={cn("flex shrink-0 items-center gap-1 text-sm text-muted underline-offset-4 hover:text-ink hover:underline", focusRing)}
                  onClick={() => setConnected((c) => c.filter((x) => x !== i.id))}
                >
                  <Check aria-hidden="true" className="size-4 text-gold-text" strokeWidth={3} />
                  Undo<span className="sr-only"> {i.id}</span>
                </button>
              ) : (
                <button type="button" className={cn(btnOutline("sm"), "shrink-0")} disabled={pending !== null} onClick={() => connect(i.id)}>
                  {pending === i.id ? <Spinner /> : null}
                  {pending === i.id ? "Connecting…" : "Connect"}
                  <span className="sr-only"> {i.id}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </WizardShell>
  );
}

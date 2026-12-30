"use client";

import { startTransition, useState } from "react";
import { BarChart3, Calculator, CalendarCheck, Check, Coins, Ellipsis, FileText, House, Landmark, Link2, Lock, Newspaper, Receipt, Search, Send, Share2, ShieldCheck, TrendingUp, Trees, Users } from "lucide-react";
import { ChoiceCard, Switch, TextField } from "@/components/app/controls";
import { useWizard, WizardShell } from "@/components/app/wizard-shell";
import { Illustration } from "@/components/illustration";
import {
  frequencies,
  heardFriend,
  heardFrom,
  heardOther,
  topics,
} from "@/content/onboarding";
import {
  update,
  type AppState,
} from "@/lib/app-store";
import { cn, focusRing, label as labelCls, panel } from "@/lib/ui";
import { ReferralDialog } from "./referral-dialog";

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

/* ---------- 6. How did you hear about us? ---------- */

const heardIcons: Record<string, React.ReactNode> = {
  "Google search": <Search aria-hidden="true" className="size-4" />,
  "Social media": <Share2 aria-hidden="true" className="size-4" />,
  [heardFriend]: <Users aria-hidden="true" className="size-4" />,
  "My accountant": <Calculator aria-hidden="true" className="size-4" />,
  "My mortgage broker": <Landmark aria-hidden="true" className="size-4" />,
  "News or podcast": <Newspaper aria-hidden="true" className="size-4" />,
  [heardOther]: <Ellipsis aria-hidden="true" className="size-4" />,
};

/**
 * Its own step (owner, 22 Dec 2026), with the same big cards as step 1.
 * Owner, 28 Dec 2026: a friend opens the referral link popup; Other opens a small text box under the cards.
 */
export function StepHeard({ s }: { s: AppState }) {
  const { next } = useWizard(6);
  const [source, setSource] = useState(s.heardFrom);
  const [other, setOther] = useState(s.heardOther);
  const [asking, setAsking] = useState(false);
  // One transition, so the popup stays up until the next step is ready and both change together.
  // Next keeps this step mounted (hidden): left open, the popup would come back when the user presses Back.
  const nextFromPopup = () =>
    startTransition(() => {
      setAsking(false);
      next();
    });
  const [error, setError] = useState("");

  return (
    <>
    <WizardShell
      n={6}
      error={error}
      onContinue={() => {
        if (!source) return setError("Pick one, or press Add later.");
        update({
          heardFrom: source,
          heardOther: source === heardOther ? other.trim() : "",
          referral: source === heardFriend ? s.referral : "",
        });
        next();
      }}
    >
      <div role="radiogroup" aria-label="How did you hear about us?" className="grid gap-3 sm:grid-cols-2">
        {heardFrom.map((h, i) => (
          <ChoiceCard
            key={h}
            role="radio"
            checked={source === h}
            onToggle={() => {
              setSource(h);
              setError("");
              if (h === heardFriend) setAsking(true);
            }}
            title={h}
            text={h === heardFriend && source === h && s.referral ? "Link added" : undefined}
            icon={heardIcons[h]}
            className={cn("h-full", i === heardFrom.length - 1 && heardFrom.length % 2 === 1 && "sm:col-span-2")}
          />
        ))}
      </div>
      {source === heardOther ? (
        <div className="ps-ai-in mt-3">
          <TextField
            label="Where did you find us?"
            placeholder="e.g. A property expo"
            value={other}
            onChange={(e) => setOther(e.target.value)}
            maxLength={80}
            autoComplete="off"
            // Ready to type right after picking Other, but not when they only come back to this step.
            autoFocus={s.heardFrom !== heardOther}
          />
        </div>
      ) : null}
    </WizardShell>
    {asking ? (
      <ReferralDialog
        saved={s.referral}
        onAdd={(referral) => update({ heardFrom: heardFriend, heardOther: "", referral })}
        onNext={nextFromPopup}
        onSkip={() => {
          update({ heardFrom: heardFriend, heardOther: "", referral: "" });
          nextFromPopup();
        }}
        onClose={() => setAsking(false)}
      />
    ) : null}
    </>
  );
}

/* ---------- 7. Turn on area intelligence ---------- */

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
  const { next } = useWizard(7);
  // Only Monthly and Quarterly are offered (owner); an older Weekly choice becomes Monthly.
  const [intel, setIntel] = useState(() => ({
    ...s.intelligence,
    frequency: frequencies.some((f) => f.id === s.intelligence.frequency) ? s.intelligence.frequency : "Monthly",
  }));
  const suburb = s.property?.suburb ? titleCase(s.property.suburb) : "your suburb";
  const chosen = topics.filter((t) => intel.topics.includes(t.id)).map((t) => t.short.toLowerCase());

  return (
    <WizardShell
      n={7}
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


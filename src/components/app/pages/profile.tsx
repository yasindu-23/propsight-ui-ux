"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Camera, Check, Crown, Globe, KeyRound, Link2, Plug, Save, Scale, ShieldCheck, Trash2, User, UserRound, X, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/app/brand-marks";
import { ChoiceCard, Dropdown, Switch, TextField } from "@/components/app/controls";
import { shrinkImage } from "@/components/app/steps/required-steps";
import { frequencies, topics } from "@/content/onboarding";
import { plans } from "@/content/site";
import { allProperties, initials, update, type AppState } from "@/lib/app-store";
import { btnGold, btnInk, btnOutline, cn, focusRing, label as labelCls, link, panel } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { IconTile } from "../kit";
import { PageSkeleton } from "../skeletons";

const DIALS = ["AU +61", "US +1", "NZ +64", "UK +44"];
const dialLabel = (d: string) => DIALS.find((x) => x.endsWith(" " + d)) ?? DIALS[0];

export function Profile() {
  return (
    <AppShell title="Your profile" skeleton={<PageSkeleton />}>
      {(s) => <ProfileBody s={s} />}
    </AppShell>
  );
}

const sections = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "security", label: "Sign-in and security", icon: ShieldCheck },
  { id: "plan", label: "Plan and billing", icon: Crown },
  { id: "connected", label: "Connected accounts", icon: Link2 },
  { id: "intelligence", label: "Area intelligence", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "legal", label: "Legal", icon: Scale },
  { id: "delete", label: "Delete account", icon: Trash2 },
] as const;
const sectionIcon = (id: string): LucideIcon => sections.find((x) => x.id === id)?.icon ?? UserRound;

function ProfileBody({ s }: { s: AppState }) {
  const [active, setActive] = useState<string>(sections[0].id);

  // Highlight the section in view.
  useEffect(() => {
    const els = sections.map((x) => document.getElementById(x.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Profile sections" className="sticky top-16 z-20 -mx-4 mb-6 bg-paper px-4 py-2 sm:-mx-8 sm:px-8 lg:top-24 lg:mx-0 lg:mb-0 lg:self-start lg:px-0 lg:py-0">
        <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-0.5 lg:overflow-visible">
          {sections.map((x) => {
            const on = active === x.id;
            return (
              <li key={x.id} className="shrink-0">
                <a
                  href={`#${x.id}`}
                  aria-current={on ? "true" : undefined}
                  onClick={() => setActive(x.id)}
                  className={cn(
                    "flex h-10 items-center gap-2 whitespace-nowrap rounded-[var(--radius)] px-3 text-sm transition-colors",
                    "border lg:border-0",
                    focusRing,
                    on ? "border-transparent bg-peach/80 font-medium text-ink [&>svg]:text-gold-text" : "border-line bg-white text-body hover:text-ink lg:bg-transparent lg:hover:bg-white",
                  )}
                >
                  <x.icon aria-hidden="true" className="size-4" /> {x.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0 space-y-6">
        <ProfileSection s={s} />
        <SecuritySection s={s} />
        <PlanSection s={s} />
        <ConnectedSection s={s} />
        <IntelligenceSection s={s} />
        <Section id="notifications" title="Notifications">
          <Switch
            label="Weekly check-in email"
            text="A short email each week with what needs your attention."
            checked={s.welcomeReminder}
            onChange={(on) => update({ welcomeReminder: on })}
          />
          <p className="mt-4 text-xs text-muted">Changes save straight away.</p>
        </Section>
        <Section id="legal" title="Legal">
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/privacy" className={link}>
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={link}>
                Terms of service
              </Link>
            </li>
          </ul>
        </Section>
        <DeleteSection />
      </div>
    </div>
  );
}

function Section({ id, title, text, children }: { id: string; title: string; text?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={cn(panel, "scroll-mt-36 p-5 sm:p-6 lg:scroll-mt-24")}>
      <div className="flex items-center gap-3">
        <IconTile icon={sectionIcon(id)} size="md" />
        <div>
          <h2 id={`${id}-h`} className="text-xl font-medium leading-tight">
            {title}
          </h2>
          {text ? <p className="mt-0.5 text-sm text-muted">{text}</p> : null}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/* ---------- Profile ---------- */

function ProfileSection({ s }: { s: AppState }) {
  const [name, setName] = useState(s.profile.name);
  const [dial, setDial] = useState(s.profile.dial);
  const [phone, setPhone] = useState(s.profile.phone);
  const [whatsapp, setWhatsapp] = useState(s.profile.whatsapp);
  const [photo, setPhoto] = useState(s.profile.photo);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function onPhoto(file?: File) {
    if (!file) return;
    setPhoto(await shrinkImage(file, 240));
    setSaved(false);
  }

  function save() {
    if (name.trim().length < 2) return setError("Enter your full name.");
    update((st) => ({ profile: { ...st.profile, name: name.trim(), dial, phone: phone.trim(), whatsapp: whatsapp && !!phone.trim(), photo } }));
    setSaved(true);
  }

  const touched = () => setSaved(false);

  return (
    <Section id="profile" title="Profile" text="How your accountant and agent see you.">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-5"
      >
        <div className="flex items-center gap-4">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="size-16 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-ink font-display text-xl font-semibold text-white">
              {name.trim() ? initials(name) : <User className="size-6" />}
            </span>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className={cn(btnOutline("sm"), "cursor-pointer focus-within:ring-2 focus-within:ring-gold")}>
              <Camera aria-hidden="true" className="size-4" /> {photo ? "Change photo" : "Add a photo"}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
            {photo ? (
              <button
                type="button"
                className={cn("inline-flex items-center gap-1 text-xs text-muted underline-offset-4 hover:text-ink hover:underline", focusRing)}
                onClick={() => {
                  setPhoto(null);
                  touched();
                }}
              >
                <Trash2 aria-hidden="true" className="size-3.5" /> Remove photo
              </button>
            ) : null}
          </div>
        </div>

        <TextField
          label="Full name"
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
            touched();
          }}
          error={error || undefined}
        />
        <TextField label="Email" value={s.session?.email ?? ""} readOnly />

        <div>
          <label htmlFor="profile-phone" className={labelCls}>
            Mobile <span className="font-normal text-muted">(optional)</span>
          </label>
          <div className="flex gap-2">
            <div className="w-[120px] shrink-0">
              <Dropdown label="Country code" hideLabel value={dialLabel(dial)} options={DIALS} onChange={(v) => {
                setDial(v.split(" ")[1]);
                touched();
              }} />
            </div>
            <input
              id="profile-phone"
              type="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                touched();
              }}
              className="h-11 w-full rounded-[var(--radius)] border border-line bg-white px-3.5 text-base text-ink focus-visible:border-rule focus-visible:outline-none sm:text-sm"
            />
          </div>
        </div>

        <Switch
          label="WhatsApp reminders"
          text={whatsapp && !phone.trim() ? "Add your mobile number above so we can send them." : "Renewals and task reminders on WhatsApp."}
          checked={whatsapp}
          onChange={(on) => {
            setWhatsapp(on);
            touched();
          }}
        />

        <div className="flex items-center gap-3">
          <button type="submit" className={btnGold("md")}>
            <Save aria-hidden="true" className="size-4" /> Save profile
          </button>
          <p role="status" className="text-sm text-gold-text">
            {saved ? "Saved." : ""}
          </p>
        </div>
      </form>
    </Section>
  );
}

/* ---------- Sign-in and security ---------- */

function SecuritySection({ s }: { s: AppState }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function change() {
    setDone(false);
    if (!current) return setError("Enter your current password.");
    if (next.length < 8) return setError("Your new password needs at least 8 characters.");
    if (next !== again) return setError("The new passwords don't match.");
    setError("");
    setCurrent("");
    setNext("");
    setAgain("");
    setDone(true);
  }

  return (
    <Section id="security" title="Sign-in and security">
      <Switch
        label="Two-step sign-in"
        text={s.twoFactor ? "We send a code to your phone or email each time you sign in." : "Adds a code on top of your password. Recommended."}
        checked={s.twoFactor}
        onChange={(on) => update({ twoFactor: on })}
      />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          change();
        }}
        className="mt-6 border-t border-line pt-5"
      >
        <h3 className="text-base font-medium">Change password</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <TextField label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <TextField label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          <TextField label="New password again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className={btnInk("md")}>
            <KeyRound aria-hidden="true" className="size-4" /> Change password
          </button>
          <p role="status" className={cn("text-sm", error ? "font-medium text-danger" : "text-muted")}>
            {error || (done ? "Demo: your password was not changed. The real app would email you to confirm." : "")}
          </p>
        </div>
      </form>
    </Section>
  );
}

/* ---------- Plan and billing ---------- */

/** What the trial includes, and how much of it is used. */
function Usage({ s }: { s: AppState }) {
  const mb = s.documents.reduce((n, d) => n + d.size, 0) / 1_000_000;
  const rows = [
    { label: "Properties", used: allProperties(s).length, limit: 10, text: (n: number) => String(n) },
    { label: "Document storage", used: mb, limit: 1000, text: (n: number) => (n >= 1000 ? `${n / 1000} GB` : `${n < 1 ? n.toFixed(1) : Math.round(n)} MB`) },
    { label: "People with access", used: s.team.length + (s.accountant.invited ? 1 : 0), limit: 5, text: (n: number) => String(n) },
  ];
  return (
    <div className="mt-6">
      <h3 className="text-lg font-medium">What you&apos;ve used</h3>
      <dl className="mt-3 grid gap-5 sm:grid-cols-3">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="text-sm text-muted">{r.label}</dt>
            <dd className="mt-0.5 text-sm">
              <span className="font-display text-xl">{r.text(r.used)}</span> of {r.text(r.limit)}
            </dd>
            <dd aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
              <div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, Math.max(2, (r.used / r.limit) * 100))}%` }} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted">Limits shown are examples for this demo.</p>
    </div>
  );
}

function PlanSection({ s }: { s: AppState }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Section id="plan" title="Plan and billing">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] bg-peach/50 px-4 py-3">
        <p className="text-sm text-ink">
          <span className="font-semibold">Free trial</span>, 14 days left
        </p>
        <Link href="/plans" className={cn(link, "text-sm")}>
          Compare plans
        </Link>
      </div>

      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {plans.map((p) => {
          const on = picked === p.id;
          return (
            <li key={p.id} className={cn("flex flex-col rounded-[var(--radius)] border p-4", on ? "border-transparent bg-peach/70" : "border-line bg-white")}>
              <p className="font-display text-lg text-ink">{p.name}</p>
              <p className="mt-1 text-ink">
                <span className="font-display text-2xl">A${p.quarterly}</span>
                <span className="text-xs text-muted"> per quarter</span>
              </p>
              <p className="mt-1 text-xs text-muted">{p.properties}</p>
              <p className="mt-2 flex-1 text-xs text-muted">{p.forWho}</p>
              <button type="button" className={cn(btnOutline("sm"), "mt-4 w-full")} aria-pressed={on} onClick={() => setPicked(p.id)}>
                {on ? <Check aria-hidden="true" className="size-4 text-gold-text" /> : <Crown aria-hidden="true" className="size-4 text-gold-text" />} {on ? "Picked" : `Choose ${p.name}`}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className="mt-3 text-xs text-muted">
        {picked ? `Demo: no payment taken. ${plans.find((p) => p.id === picked)?.name} is shown as your pick only.` : "Prices in Australian dollars. No card needed during the trial."}
      </p>
      <Usage s={s} />
    </Section>
  );
}

/* ---------- Connected accounts ---------- */

function ConnectedSection({ s }: { s: AppState }) {
  return (
    <Section id="connected" title="Connected accounts" text="Email, accounting, calendar and storage apps linked to your property.">
      {s.connected.length ? (
        <ul className="flex flex-wrap gap-2">
          {s.connected.map((id) => (
            <li key={id} className="flex items-center gap-2 rounded-[var(--radius)] border border-line px-3 py-2 text-sm text-ink [&_svg]:size-5">
              <BrandMark name={id} />
              {id}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nothing connected yet.</p>
      )}
      <Link href="/integrations" className={cn(btnOutline("md"), "mt-4")}>
        <Plug aria-hidden="true" className="size-4" /> Manage integrations
      </Link>
    </Section>
  );
}

/* ---------- Area intelligence ---------- */

function IntelligenceSection({ s }: { s: AppState }) {
  const intel = s.intelligence;
  const set = (change: Partial<AppState["intelligence"]>) => update((st) => ({ intelligence: { ...st.intelligence, ...change } }));
  return (
    <Section id="intelligence" title="Area intelligence">
      <Switch
        label="Area reports"
        text={s.property ? `News and numbers for ${s.property.suburb}, sent by email.` : "News and numbers for your suburb, sent by email."}
        checked={intel.on}
        onChange={(on) => set({ on })}
      />
      {intel.on ? (
        <div className="mt-6 space-y-6">
          <fieldset>
            <legend className={labelCls}>How often</legend>
            <div role="radiogroup" aria-label="How often" className="grid gap-2.5 sm:grid-cols-2">
              {frequencies.map((f) => (
                <ChoiceCard key={f.id} role="radio" checked={intel.frequency === f.id} onToggle={() => set({ frequency: f.id })} title={f.id} text={f.text} compact />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={labelCls}>What to watch</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {topics.map((t) => {
                const on = intel.topics.includes(t.id);
                return (
                  <ChoiceCard
                    key={t.id}
                    role="checkbox"
                    checked={on}
                    onToggle={() => set({ topics: on ? intel.topics.filter((x) => x !== t.id) : [...intel.topics, t.id] })}
                    title={t.short}
                    text={t.text}
                    compact
                  />
                );
              })}
            </div>
            {!intel.topics.length ? <p className="mt-2 text-xs text-muted">Pick at least one topic so your report has something in it.</p> : null}
          </fieldset>
        </div>
      ) : null}
      <p className="mt-4 text-xs text-muted">Changes save straight away.</p>
    </Section>
  );
}

/* ---------- Delete account ---------- */

function DeleteSection() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState(false);
  const ok = typed.trim() === "DELETE";

  return (
    <Section id="delete" title="Delete account" text="Removes your property, documents, photos and settings for good. This can't be undone.">
      {!open ? (
        <button type="button" className={cn(btnOutline("md"), "text-danger")} onClick={() => setOpen(true)}>
          <Trash2 aria-hidden="true" className="size-4" /> Delete my account
        </button>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) setDone(true);
          }}
          className="max-w-md space-y-4"
        >
          <TextField
            label="Type DELETE to confirm"
            autoComplete="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setDone(false);
            }}
          />
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={!ok} className={cn(btnOutline("md"), "text-danger")}>
              <Trash2 aria-hidden="true" className="size-4" /> Delete account
            </button>
            <button
              type="button"
              className={btnOutline("md")}
              onClick={() => {
                setOpen(false);
                setTyped("");
                setDone(false);
              }}
            >
              <X aria-hidden="true" className="size-4" /> Cancel
            </button>
          </div>
          <p role="status" className="text-xs text-muted">
            {done ? "Demo: nothing was deleted. In the real app your account and all its data would be removed now." : ""}
          </p>
        </form>
      )}
    </Section>
  );
}

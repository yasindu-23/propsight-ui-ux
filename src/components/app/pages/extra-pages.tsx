"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Copy, Inbox, Mail, Plus, Star, X } from "lucide-react";
import { Chip, Switch } from "@/components/app/controls";
import { Illustration } from "@/components/illustration";
import { firstName, formatMoney, inviteLink, type AppState } from "@/lib/app-store";
import { btnGold, btnOutline, cn, focusRing, input, panel } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { PageSkeleton } from "../skeletons";

/*
 * Staging pages that had no home in the demo yet (owner, 19 Dec 2026: everything staging has must be in the UI,
 * even as a demo): AI inbox, Invest and Invite a friend. All demo: nothing is sent, nothing leaves the browser.
 */

/* ---------- AI inbox ---------- */

const SAMPLE_MAIL = [
  { id: "m1", from: "Council rates", subject: "Your rates notice for the next quarter", filed: "Rates", amount: 486 },
  { id: "m2", from: "Home insurer", subject: "Policy renewal: building and contents", filed: "Insurance", amount: 1320 },
  { id: "m3", from: "Plumber", subject: "Invoice: bathroom tap repair", filed: "Invoices", amount: 180 },
];

export function AiInboxPage() {
  return <AppShell title="AI inbox" skeleton={<PageSkeleton />}>{(s) => <AiInbox s={s} />}</AppShell>;
}

function AiInbox({ s }: { s: AppState }) {
  // Staging only said "isn't enabled yet, enable it in Settings". Here it can be turned on in place.
  const [on, setOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const name = (s.session?.email ?? "you").split("@")[0].replace(/[^a-z0-9]/gi, "").toLowerCase() || "you";
  const address = `${name}@inbox.propsights.demo`;
  const country = s.property?.country ?? "AU";

  return (
    <div className="space-y-6">
      <section className={cn(panel, "grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_240px]")}>
        <div>
          <h2 className="text-2xl">Your own inbox for property mail</h2>
          <p className="mt-2 max-w-[60ch] text-[15px] text-body">
            Forward bills, receipts and notices to one address. Propsights reads each one, files it with your property and adds any due date to your tasks.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <Switch checked={on} onChange={setOn} label="Turn on your AI inbox" />
          </div>
        </div>
        <Illustration name="feature-documents" className="max-w-[240px]" sizes="240px" />
      </section>

      {on ? (
        <>
          <section className={cn(panel, "p-6")} aria-label="Your inbox address">
            <h3 className="font-sans text-base font-semibold tracking-normal">Your inbox address</h3>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input readOnly value={address} aria-label="Inbox address" className={cn(input, "bg-card font-semibold sm:max-w-md")} />
              <button
                type="button"
                className={btnGold("md")}
                onClick={() => {
                  navigator.clipboard?.writeText(address).catch(() => {});
                  setCopied(true);
                }}
              >
                {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
                {copied ? "Copied" : "Copy address"}
              </button>
            </div>
            <p className="mt-2 text-sm text-muted">Demo address: mail sent to it is not received.</p>
          </section>

          <section className={panel} aria-label="Recently filed">
            <div className="border-b border-line px-5 py-3.5">
              <h3 className="font-sans text-base font-semibold tracking-normal">Recently filed (sample)</h3>
            </div>
            <ul className="divide-y divide-line px-5">
              {SAMPLE_MAIL.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="flex min-w-0 items-start gap-3">
                    <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold-text" />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold">{m.subject}</span>
                      <span className="text-sm text-body">
                        From {m.from} · {formatMoney(m.amount, country)}
                      </span>
                    </span>
                  </span>
                  <Chip tone="gold">Filed in {m.filed}</Chip>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <div className={cn(panel, "flex items-center gap-3 p-5 text-[15px] text-body")}>
          <Inbox aria-hidden="true" className="size-5 text-muted" /> Your inbox is off. Turn it on above to get your address.
        </div>
      )}
    </div>
  );
}

/* ---------- Invest ---------- */

const GOALS = ["Grow my portfolio", "Steady rental income", "Buy my next home", "Pay off my loan sooner"] as const;
const MATTERS = ["Good schools", "Transport", "Low vacancy", "Price growth", "Rental yield", "Low flood risk"] as const;
const SUBURBS = [
  { name: "Brunswick", state: "VIC", median: 1_250_000, growth: 4.8, yield: 3.4, tags: ["Transport", "Price growth", "Good schools"] },
  { name: "Ipswich", state: "QLD", median: 620_000, growth: 9.1, yield: 4.9, tags: ["Rental yield", "Price growth", "Low vacancy"] },
  { name: "Parramatta", state: "NSW", median: 1_180_000, growth: 5.2, yield: 3.9, tags: ["Transport", "Low vacancy"] },
  { name: "Joondalup", state: "WA", median: 840_000, growth: 11.4, yield: 4.4, tags: ["Price growth", "Good schools", "Low flood risk"] },
  { name: "Glenelg", state: "SA", median: 1_050_000, growth: 6.3, yield: 3.6, tags: ["Low flood risk", "Transport"] },
  { name: "Hobart", state: "TAS", median: 700_000, growth: 2.1, yield: 4.6, tags: ["Rental yield", "Low vacancy"] },
];

export function InvestPage() {
  return <AppShell title="Invest" skeleton={<PageSkeleton />}>{() => <Invest />}</AppShell>;
}

function Invest() {
  const [view, setView] = useState<"Explore" | "Watchlist">("Explore");
  const [goal, setGoal] = useState<(typeof GOALS)[number] | null>(null);
  const [matters, setMatters] = useState<string[]>([]);
  const [watch, setWatch] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);

  const score = (sb: (typeof SUBURBS)[number]) => sb.tags.filter((t) => matters.includes(t)).length;
  const ranked = [...SUBURBS].sort((a, b) => score(b) - score(a) || b.growth - a.growth);
  const list = view === "Explore" ? ranked : ranked.filter((sb) => watch.includes(sb.name));
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const chip = (active: boolean) =>
    cn("h-9 rounded-[var(--radius)] border px-3.5 text-sm transition-colors", focusRing, active ? "border-transparent bg-peach text-ink" : "border-line bg-white text-body hover:border-rule");

  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="Invest view" className="inline-flex gap-1 rounded-[var(--radius)] bg-white p-1">
        {(["Explore", "Watchlist"] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className={cn("h-9 rounded-[var(--radius)] px-4 text-sm", focusRing, view === v ? "bg-peach font-semibold text-ink" : "text-body")}>
            {v}
            {v === "Watchlist" && watch.length ? <span className="ml-1.5 text-gold-text">{watch.length}</span> : null}
          </button>
        ))}
      </div>

      {view === "Explore" ? (
        <section className={cn(panel, "space-y-5 p-6")} aria-label="Your search">
          <div>
            <h2 className="font-sans text-base font-semibold tracking-normal">1. Your goal</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(goal === g ? null : g)} className={chip(goal === g)}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-sans text-base font-semibold tracking-normal">2. What matters to you</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {MATTERS.map((m) => (
                <button key={m} type="button" aria-pressed={matters.includes(m)} onClick={() => setMatters(toggle(matters, m))} className={chip(matters.includes(m))}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm text-body">3. Compare suburbs below: tick up to three. Suburbs that match more of what matters come first.</p>
        </section>
      ) : null}

      {compare.length >= 2 ? (
        <section className={cn(panel, "overflow-x-auto p-5")} aria-label="Compare suburbs">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-sans text-base font-semibold tracking-normal">Comparing {compare.length} suburbs</h2>
            <button type="button" className="text-sm text-muted hover:text-ink" onClick={() => setCompare([])}>
              Clear
            </button>
          </div>
          <table className="mt-3 w-full min-w-[480px] text-left text-[15px]">
            <thead>
              <tr className="text-sm text-body">
                <th className="py-2 font-semibold">Suburb</th>
                <th className="py-2 font-semibold">Median price</th>
                <th className="py-2 font-semibold">12-month growth</th>
                <th className="py-2 font-semibold">Rental yield</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SUBURBS.filter((sb) => compare.includes(sb.name)).map((sb) => (
                <tr key={sb.name}>
                  <td className="py-2 font-semibold">
                    {sb.name} {sb.state}
                  </td>
                  <td className="py-2 tabular-nums">{formatMoney(sb.median, "AU")}</td>
                  <td className="py-2 tabular-nums">+{sb.growth}%</td>
                  <td className="py-2 tabular-nums">{sb.yield}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {list.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((sb) => {
            const watched = watch.includes(sb.name);
            const picked = compare.includes(sb.name);
            return (
              <li key={sb.name} className={cn(panel, "flex flex-col p-5")}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-sans text-lg font-semibold tracking-normal">{sb.name}</h3>
                    <p className="text-sm text-body">{sb.state}</p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={watched}
                    aria-label={watched ? `Remove ${sb.name} from watchlist` : `Add ${sb.name} to watchlist`}
                    onClick={() => setWatch(toggle(watch, sb.name))}
                    className={cn("flex size-9 items-center justify-center rounded-full hover:bg-card", focusRing)}
                  >
                    <Star aria-hidden="true" className={cn("size-5", watched ? "fill-gold text-gold" : "text-muted")} />
                  </button>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-body">Median</dt>
                    <dd className="font-semibold tabular-nums">${Math.round(sb.median / 1000)}k</dd>
                  </div>
                  <div>
                    <dt className="text-body">Growth</dt>
                    <dd className="font-semibold tabular-nums">+{sb.growth}%</dd>
                  </div>
                  <div>
                    <dt className="text-body">Yield</dt>
                    <dd className="font-semibold tabular-nums">{sb.yield}%</dd>
                  </div>
                </dl>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {sb.tags.map((t) => (
                    <li key={t}>
                      <Chip tone={matters.includes(t) ? "gold" : "neutral"}>{t}</Chip>
                    </li>
                  ))}
                </ul>
                <label className="mt-auto flex cursor-pointer items-center gap-2 pt-4 text-sm text-body">
                  <input
                    type="checkbox"
                    className="size-4 accent-[#EE9F3A]"
                    checked={picked}
                    disabled={!picked && compare.length >= 3}
                    onChange={() => setCompare(toggle(compare, sb.name))}
                  />
                  Compare
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={cn(panel, "p-8 text-center text-[15px] text-body")}>No suburbs on your watchlist yet. Tap the star on a suburb to keep it here.</div>
      )}
      <p className="text-sm text-muted">Demo figures for illustration only. This is not financial advice.</p>
    </div>
  );
}

/* ---------- Invite a friend ---------- */

export function ReferralsPage() {
  return <AppShell title="Invite a friend" skeleton={<PageSkeleton />}>{(s) => <Referrals s={s} />}</AppShell>;
}

function Referrals({ s }: { s: AppState }) {
  const link = inviteLink(s);
  const who = s.profile.name ? firstName(s) : "A friend";
  const [message, setMessage] = useState(`${who} thinks you'd like Propsights: one place for your property's records, reminders and area news. Start free here: ${link}`);
  const [copied, setCopied] = useState<"" | "link" | "message">("");
  const [emails, setEmails] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const copy = (what: "link" | "message") => {
    navigator.clipboard?.writeText(what === "link" ? link : message).catch(() => {});
    setCopied(what);
  };

  return (
    <div className="space-y-6">
      <section className={cn(panel, "grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_240px]")}>
        <div>
          <h2 className="text-2xl">Give a friend a month free, get 200 AI questions</h2>
          <p className="mt-2 max-w-[60ch] text-[15px] text-body">When a friend you invite adds their first property, you both get rewarded.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <input readOnly value={link} aria-label="Your invite link" className={cn(input, "bg-card font-semibold sm:max-w-md")} />
            <button type="button" className={btnGold("md")} onClick={() => copy("link")}>
              {copied === "link" ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
              {copied === "link" ? "Copied" : "Copy link"}
            </button>
          </div>
        </div>
        <Illustration name="feature-collaboration" className="max-w-[240px]" sizes="240px" />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={cn(panel, "p-6")} aria-label="Your message">
          <h3 className="font-sans text-base font-semibold tracking-normal">Your message</h3>
          <label className="mt-3 block">
            <span className="sr-only">Message to share</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} className={cn(input, "h-auto py-2.5 leading-relaxed")} />
          </label>
          <button type="button" className={cn(btnOutline("sm"), "mt-3")} onClick={() => copy("message")}>
            {copied === "message" ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
            {copied === "message" ? "Copied" : "Copy message"}
          </button>
        </section>

        <section className={cn(panel, "p-6")} aria-label="Invite by email">
          <h3 className="font-sans text-base font-semibold tracking-normal">Invite by email</h3>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!email.includes("@") || emails.includes(email)) return;
              setEmails([...emails, email]);
              setEmail("");
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Friend&apos;s email</span>
              <input type="email" value={email} placeholder="friend@email.com" onChange={(e) => setEmail(e.target.value)} className={input} />
            </label>
            <button type="submit" className={btnOutline("md")}>
              <Plus aria-hidden="true" className="size-4" /> Invite
            </button>
          </form>
          {emails.length ? (
            <ul className="mt-3 divide-y divide-line">
              {emails.map((e) => (
                <li key={e} className="flex items-center justify-between gap-3 py-2 text-[15px]">
                  {e}
                  <span className="flex items-center gap-2">
                    <Chip tone="gold">Invited</Chip>
                    <button type="button" aria-label={`Remove ${e}`} className="text-muted hover:text-ink" onClick={() => setEmails(emails.filter((x) => x !== e))}>
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-3 text-sm text-muted">Demo: no email is sent.</p>
        </section>
      </div>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Your rewards">
        {[
          ["Invited", emails.length],
          ["Joined", 0],
          ["Rewarded", 0],
        ].map(([k, v]) => (
          <div key={k} className={cn(panel, "px-5 py-4")}>
            <p className="text-sm text-body">{k}</p>
            <p className="text-3xl font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </section>
      <Link href="/plans" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-text hover:underline">
        How rewards work <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

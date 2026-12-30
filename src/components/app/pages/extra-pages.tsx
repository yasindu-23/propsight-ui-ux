"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Banknote, Check, Compass, Copy, GitCompareArrows, GraduationCap, House, Inbox, KeyRound, MapPin, Percent, Plus, RotateCcw, Star, Tag, Target, TrainFront, TrendingUp, Umbrella, X, type LucideIcon } from "lucide-react";
import { Chip, Switch } from "@/components/app/controls";
import { Illustration } from "@/components/illustration";
import { sampleMail, sampleSuburbs } from "@/content/dummy-data";
import { firstName, formatMoney, inviteLink, type AppState } from "@/lib/app-store";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn, focusRing, input, panel } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { Badge, FilterBar, FilterSelect, IconTile, SearchBox, SectionTitle, SortSelect, Tabs, Modal, moreLink } from "../kit";
import { PageSkeleton } from "../skeletons";

/*
 * Staging pages that had no home in the demo yet (owner, 19 Dec 2026: everything staging has must be in the UI,
 * even as a demo): AI inbox, Invest and Invite a friend. All demo: nothing is sent, nothing leaves the browser.
 */

/* ---------- AI inbox ---------- */

export function AiInboxPage() {
  return <AppShell title="AI Inbox" skeleton={<PageSkeleton />}>{(s) => <AiInbox s={s} />}</AppShell>;
}

function AiInbox({ s }: { s: AppState }) {
  // Staging only said "isn't enabled yet, enable it in Settings". Here it can be turned on in place.
  const [on, setOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const name = (s.session?.email ?? "you").split("@")[0].replace(/[^a-z0-9]/gi, "").toLowerCase() || "you";
  const address = `${name}@inbox.propsights.demo`;
  const country = s.property?.country ?? "AU";
  const [folder, setFolder] = useState("All");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const folders = ["All", ...new Set(sampleMail.map((m) => m.filed))];
  const mail = sampleMail.filter((m) => (folder === "All" || m.filed === folder) && (!q || `${m.subject} ${m.from}`.toLowerCase().includes(q)));
  const clear = () => {
    setFolder("All");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <section className={cn(panel, "grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_240px]")}>
        <div>
          <h2 className="text-2xl font-medium sm:text-[1.75rem]">Your own inbox for property mail</h2>
          <p className="mt-2 max-w-[60ch] text-sm text-muted">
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
            <SectionTitle icon={Inbox} title="Your inbox address" />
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
            <p className="mt-2 text-xs text-muted">Demo address: mail sent to it is not received.</p>
          </section>

          <section className={panel} aria-label="Recently filed">
            <div className="space-y-3 border-b border-line p-5">
              <SectionTitle icon={Check} title="Recently filed (sample)" />
              <Tabs label="Filed in" value={folder} onChange={setFolder} options={folders.map((f) => ({ id: f, label: f, icon: iconOf(f, Inbox), count: sampleMail.filter((m) => f === "All" || m.filed === f).length }))} />
              <FilterBar label="Filter mail" shown={mail.length} total={sampleMail.length} onClear={q || folder !== "All" ? clear : undefined}>
                <SearchBox label="Search mail" placeholder="Search by sender or subject" value={query} onChange={setQuery} />
              </FilterBar>
            </div>
            {mail.length ? null : <p className="px-5 py-6 text-sm text-muted">No mail matches.</p>}
            <ul className="divide-y divide-line px-5">
              {mail.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <IconTile icon={iconOf(m.filed, Inbox)} size="md" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{m.subject}</span>
                      <span className="text-xs text-muted">
                        From {m.from}, {formatMoney(m.amount, country)}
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
        <div className={cn(panel, "flex items-center gap-3 p-5 text-sm text-muted")}>
          <IconTile icon={Inbox} size="md" /> Your inbox is off. Turn it on above to get your address.
        </div>
      )}
    </div>
  );
}

/* ---------- Invest ---------- */

const GOALS = ["Grow my portfolio", "Steady rental income", "Buy my next home", "Pay off my loan sooner"] as const;
const MATTERS = ["Good schools", "Transport", "Low vacancy", "Price growth", "Rental yield", "Low flood risk"] as const;
const goalIcon: Record<string, LucideIcon> = { "Grow my portfolio": TrendingUp, "Steady rental income": Banknote, "Buy my next home": House, "Pay off my loan sooner": Target };
const matterIcon: Record<string, LucideIcon> = { "Good schools": GraduationCap, Transport: TrainFront, "Low vacancy": KeyRound, "Price growth": TrendingUp, "Rental yield": Percent, "Low flood risk": Umbrella };
const ANY_STATE = "All states";
const ANY_PRICE = "Any price";
const PRICES: Record<string, (n: number) => boolean> = { "Under $750k": (n) => n < 750_000, "$750k to $1.1m": (n) => n >= 750_000 && n <= 1_100_000, "Over $1.1m": (n) => n > 1_100_000 };
const INVEST_SORTS = ["Best match", "Highest growth", "Highest yield", "Lowest price"] as const;

export function InvestPage() {
  return <AppShell title="Invest" skeleton={<PageSkeleton />}>{() => <Invest />}</AppShell>;
}

const tagReasons: Record<string, string> = {
  Transport: "Trains or trams close by, which tenants look for first.",
  "Price growth": "Prices here have grown over the last 12 months.",
  "Good schools": "Families look here first, and tend to stay longer.",
  "Rental yield": "Rent is high compared with the price.",
  "Low vacancy": "Few homes sit empty, so they rent quickly.",
  "Low flood risk": "Less chance of flood damage and higher insurance.",
};

function Invest() {
  const [view, setView] = useState<"Explore" | "Watchlist">("Explore");
  const [goal, setGoal] = useState<(typeof GOALS)[number] | null>(null);
  const [matters, setMatters] = useState<string[]>([]);
  const [watch, setWatch] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);

  const score = (sb: (typeof sampleSuburbs)[number]) => sb.tags.filter((t) => matters.includes(t)).length;
  const ranked = [...sampleSuburbs].sort((a, b) => score(b) - score(a) || b.growth - a.growth);
  const [state, setState] = useState(ANY_STATE);
  const [price, setPrice] = useState(ANY_PRICE);
  const [sort, setSort] = useState<string>(INVEST_SORTS[0]);
  const [query, setQuery] = useState("");
  const [openName, setOpenName] = useState<string | null>(null);
  const opened = sampleSuburbs.find((sb) => sb.name === openName);
  const q = query.trim().toLowerCase();
  const inView = view === "Explore" ? ranked : ranked.filter((sb) => watch.includes(sb.name));
  const list = inView.filter((sb) => (state === ANY_STATE || sb.state === state) && (price === ANY_PRICE || PRICES[price](sb.median)) && (!q || sb.name.toLowerCase().includes(q)));
  if (sort === "Highest growth") list.sort((a, b) => b.growth - a.growth);
  if (sort === "Highest yield") list.sort((a, b) => b.yield - a.yield);
  if (sort === "Lowest price") list.sort((a, b) => a.median - b.median);
  const filtered = !!q || state !== ANY_STATE || price !== ANY_PRICE;
  const clear = () => {
    setState(ANY_STATE);
    setPrice(ANY_PRICE);
    setQuery("");
  };
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const chip = (active: boolean) =>
    cn("inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border px-3.5 text-sm transition-colors sm:h-9 [&>svg]:size-4", focusRing, active ? "border-transparent bg-peach text-ink [&>svg]:text-gold-text" : "border-line bg-white text-body hover:border-rule [&>svg]:text-muted");

  return (
    <div className="space-y-6">
      <Tabs
        label="Invest view"
        value={view}
        onChange={setView}
        options={[
          { id: "Explore", label: "Explore", icon: Compass, count: sampleSuburbs.length },
          { id: "Watchlist", label: "Watchlist", icon: Star, count: watch.length },
        ]}
      />

      {view === "Explore" ? (
        <section className={cn(panel, "space-y-5 p-6")} aria-label="Your search">
          <div>
            <h2 className="text-lg font-medium">1. Your goal</h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {GOALS.map((g) => {
                const Icon = goalIcon[g];
                return (
                  <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(goal === g ? null : g)} className={chip(goal === g)}>
                    <Icon aria-hidden="true" /> {g}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <h2 className="text-lg font-medium">2. What matters to you</h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {MATTERS.map((m) => {
                const Icon = matterIcon[m];
                return (
                  <button key={m} type="button" aria-pressed={matters.includes(m)} onClick={() => setMatters(toggle(matters, m))} className={chip(matters.includes(m))}>
                    <Icon aria-hidden="true" /> {m}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-muted">3. Compare suburbs below: tick up to three. Suburbs that match more of what matters come first.</p>
        </section>
      ) : null}

      {compare.length >= 2 ? (
        <section className={cn(panel, "overflow-x-auto p-5")} aria-label="Compare suburbs">
          <SectionTitle
            icon={GitCompareArrows}
            title={`Comparing ${compare.length} suburbs`}
            right={
              <button type="button" className={btnOutline("sm")} onClick={() => setCompare([])}>
                <X aria-hidden="true" className="size-3.5" /> Clear
              </button>
            }
          />
          <table className="mt-3 w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th className="py-2 font-semibold">Suburb</th>
                <th className="py-2 font-semibold">Median price</th>
                <th className="py-2 font-semibold">12-month growth</th>
                <th className="py-2 font-semibold">Rental yield</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sampleSuburbs.filter((sb) => compare.includes(sb.name)).map((sb) => (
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

      {inView.length ? (
        <FilterBar label="Filter suburbs" shown={list.length} total={inView.length} onClear={filtered ? clear : undefined}>
          <SearchBox label="Search suburbs" placeholder="Search suburbs" value={query} onChange={setQuery} />
          <FilterSelect label="State" icon={MapPin} value={state} any={ANY_STATE} options={[...new Set(sampleSuburbs.map((sb) => sb.state))]} onChange={setState} />
          <FilterSelect label="Price" icon={Tag} value={price} any={ANY_PRICE} options={Object.keys(PRICES)} onChange={setPrice} />
          <SortSelect value={sort} options={INVEST_SORTS} onChange={setSort} />
        </FilterBar>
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
                    <h3 className="text-xl font-medium">{sb.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <MapPin aria-hidden="true" className="size-3.5" /> {sb.state}
                    </p>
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
                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-card p-3 text-xs [&_dd]:mt-0.5 [&_dd]:text-sm [&_dt]:flex [&_dt]:items-center [&_dt]:gap-1 [&_dt]:text-muted">
                  <div>
                    <dt>
                      <Tag aria-hidden="true" className="size-3.5" /> Median
                    </dt>
                    <dd className="font-medium tabular-nums">{sb.median >= 1_000_000 ? `$${(sb.median / 1_000_000).toFixed(2)}m` : `$${Math.round(sb.median / 1000)}k`}</dd>
                  </div>
                  <div>
                    <dt>
                      <TrendingUp aria-hidden="true" className="size-3.5" /> Growth
                    </dt>
                    <dd className="font-medium tabular-nums">+{sb.growth}%</dd>
                  </div>
                  <div>
                    <dt>
                      <Percent aria-hidden="true" className="size-3.5" /> Yield
                    </dt>
                    <dd className="font-medium tabular-nums">{sb.yield}%</dd>
                  </div>
                </dl>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {sb.tags.map((t) => (
                    <li key={t}>
                      <Badge tone={matters.includes(t) ? "gold" : "muted"} icon={matterIcon[t]}>
                        {t}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <button type="button" aria-haspopup="dialog" onClick={() => setOpenName(sb.name)} className={cn(moreLink, "mt-4 min-h-8 self-start")}>
                  Why {sb.name}?
                </button>
                <label className="mt-auto flex cursor-pointer items-center gap-2 pt-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    className="size-4 accent-gold"
                    checked={picked}
                    disabled={!picked && compare.length >= 3}
                    onChange={() => setCompare(toggle(compare, sb.name))}
                  />
                  <GitCompareArrows aria-hidden="true" className="size-3.5" /> Compare
                </label>
              </li>
            );
          })}
        </ul>
      ) : inView.length ? (
        <div className={cn(panel, "px-5 py-10 text-center")}>
          <p className="text-sm text-muted">No suburbs match these filters.</p>
          <button type="button" className={cn(btnOutline("sm"), "mt-3")} onClick={clear}>
            <RotateCcw aria-hidden="true" className="size-3.5" /> Clear filters
          </button>
        </div>
      ) : (
        <div className={cn(panel, "p-8 text-center text-sm text-muted")}>No suburbs on your watchlist yet. Tap the star on a suburb to keep it here.</div>
      )}
      <p className="text-xs text-muted">Demo figures for illustration only. This is not financial advice.</p>
      {opened ? (
        <Modal
          icon={MapPin}
          title={`${opened.name}, ${opened.state}`}
          text={matters.length ? `Matches ${score(opened)} of the ${matters.length} things that matter to you` : "What stands out about this suburb"}
          onClose={() => setOpenName(null)}
          footer={
            <button type="button" className={watch.includes(opened.name) ? btnOutline("md") : btnGold("md")} onClick={() => setWatch(toggle(watch, opened.name))}>
              <Star aria-hidden="true" className={cn("size-4", watch.includes(opened.name) && "fill-gold text-gold")} /> {watch.includes(opened.name) ? "On your watchlist" : "Add to watchlist"}
            </button>
          }
        >
          <dl className="grid grid-cols-3 gap-3 rounded-xl bg-card p-4 text-xs [&_dd]:mt-0.5 [&_dd]:font-display [&_dd]:text-lg [&_dt]:text-muted">
            <div>
              <dt>Median price</dt>
              <dd>{formatMoney(opened.median, "AU")}</dd>
            </div>
            <div>
              <dt>12-month growth</dt>
              <dd>+{opened.growth}%</dd>
            </div>
            <div>
              <dt>Rental yield</dt>
              <dd>{opened.yield}%</dd>
            </div>
          </dl>
          <ul className="mt-5 space-y-4">
            {opened.tags.map((t) => (
              <li key={t} className="flex gap-3">
                <IconTile icon={matterIcon[t]} />
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {t} {matters.includes(t) ? <Badge tone="gold">Matters to you</Badge> : null}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{tagReasons[t]}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm">
            At this price and yield, rent would be about <strong className="font-medium">{formatMoney(Math.round((opened.median * opened.yield) / 5200), "AU")} a week</strong>.
          </p>
          <p className="mt-3 text-xs text-muted">Demo figures, not financial advice.</p>
        </Modal>
      ) : null}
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

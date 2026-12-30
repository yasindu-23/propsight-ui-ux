"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, BookOpen, Bug, Check, ChevronDown, MessageSquare, Search } from "lucide-react";
import { Chip, TextField } from "@/components/app/controls";
import { btnGold, btnOutline, cn, focusRing, input, label, textarea } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { PageSkeleton } from "../skeletons";

export function HelpPage() {
  return (
    <AppShell title="Help" skeleton={<PageSkeleton />}>
      {() => <HelpBody />}
    </AppShell>
  );
}

type Guide = { id: string; title: string; summary: string; steps: string[]; href: string; cta: string };

const guides: Guide[] = [
  {
    id: "add-property",
    title: "Add a property",
    summary: "Put in your address and a few details so Propsights can track it.",
    steps: ["Open setup and go to the property step.", "Start typing your address and pick it from the list.", "Check the bedrooms, bathrooms and car spaces, then save."],
    href: "/onboarding/3",
    cta: "Add a property",
  },
  {
    id: "invite-accountant",
    title: "Invite your accountant",
    summary: "Give your accountant access to the documents you choose to share.",
    steps: ["Open the accountant step in setup.", "Enter their name and email. Their firm is optional.", "Press Invite. You can then message them from Messages."],
    href: "/onboarding/5",
    cta: "Invite your accountant",
  },
  {
    id: "connect-email",
    title: "Connect your email",
    summary: "Let Propsights find bills, rates notices and receipts in your inbox.",
    steps: ["Open Integrations.", "Choose Gmail or Outlook and sign in.", "We only read property-related emails. You can disconnect at any time."],
    href: "/integrations",
    cta: "Open Integrations",
  },
  {
    id: "area-intelligence",
    title: "Turn on area intelligence",
    summary: "Get news about your suburb that could affect your property.",
    steps: ["Open the area intelligence step in setup.", "Turn it on and pick the topics you care about.", "Choose how often you want updates."],
    href: "/onboarding/7",
    cta: "Set up area intelligence",
  },
  {
    id: "ai-report",
    title: "Read your AI report",
    summary: "A plain-English summary of your property, its area and what to do next.",
    steps: ["Open your report.", "Read the summary at the top first.", "Each section says where its facts came from."],
    href: "/report",
    cta: "Open your report",
  },
  {
    id: "export-pdf",
    title: "Save your report as a PDF",
    summary: "Keep a copy of your report or send it to someone.",
    steps: ["Open your report.", "Press Save as PDF.", "In the print window, choose Save as PDF as the destination."],
    href: "/report",
    cta: "Open your report",
  },
  {
    id: "ask-ai",
    title: "Ask the AI assistant",
    summary: "Ask questions about your property in your own words.",
    steps: ["Open AI assistant from the menu.", "Pick a suggested question or type your own.", "Answers come from your own records and say where the facts came from."],
    href: "/assistant",
    cta: "Open AI assistant",
  },
];

const problemTypes = ["Something's broken", "Wrong data", "Slow or not responding", "Suggestion"] as const;

type Report = { id: string; type: string; summary: string; at: number };

function HelpBody() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <p className="text-[15px] text-muted">Find a quick guide, tell us about a problem, or talk to our team.</p>

      <ul className="grid gap-3 sm:grid-cols-3">
        <HelpCard href="#guides" icon={<BookOpen aria-hidden="true" className="size-5" />} title="Browse guides" text="Short how-tos for each part of Propsights." />
        <HelpCard href="#report" icon={<Bug aria-hidden="true" className="size-5" />} title="Report a problem" text="Something broken, wrong or slow? Tell us." />
        <HelpCard href="/messages" icon={<MessageSquare aria-hidden="true" className="size-5" />} title="Talk to our team" text="Send us a message in Messages." />
      </ul>

      <Guides />
      <ReportForm />
    </div>
  );
}

function HelpCard({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  const onClick = (e: React.MouseEvent) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, "", href);
    showSection(href.slice(1));
  };
  return (
    <li>
      <Link href={href} onClick={onClick} className={cn("ps-press flex h-full flex-col rounded-[var(--radius)] border border-line bg-white p-4 hover:border-rule", focusRing)}>
        <span className="flex size-10 items-center justify-center rounded-[var(--radius)] bg-card text-gold-text">{icon}</span>
        <span className="mt-3 text-base font-semibold text-ink">{title}</span>
        <span className="mt-0.5 text-sm text-muted">{text}</span>
      </Link>
    </li>
  );
}

/** Scroll to a section and put focus on its first field, so keyboard and screen reader users land in the right place. */
function showSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  const field = el.querySelector<HTMLElement>("[data-first-field]");
  field?.focus({ preventScroll: true });
}

function Guides() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const shown = q ? guides.filter((g) => [g.title, g.summary, ...g.steps].join(" ").toLowerCase().includes(q)) : guides;

  return (
    <section id="guides" aria-labelledby="guides-h" className="scroll-mt-24">
      <h2 id="guides-h" className="text-xl">
        Guides
      </h2>
      <div className="relative mt-3">
        <label htmlFor="guide-search" className="sr-only">
          Search guides
        </label>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          id="guide-search"
          data-first-field
          type="search"
          className={cn(input, "pl-10")}
          placeholder="Search guides, for example “accountant”"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {q ? `${shown.length} ${shown.length === 1 ? "guide" : "guides"} found` : ""}
      </p>

      {shown.length ? (
        <ul className={cn("mt-3 divide-y divide-line rounded-[var(--radius)] border border-line bg-white")}>
          {shown.map((g) => {
            const open = openId === g.id;
            return (
              <li key={g.id}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`guide-${g.id}`}
                    onClick={() => setOpenId(open ? null : g.id)}
                    className={cn("flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-card", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-ink">{g.title}</span>
                      <span className="block text-sm text-muted">{g.summary}</span>
                    </span>
                    <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-muted transition-transform motion-reduce:transition-none", open && "rotate-180")} />
                  </button>
                </h3>
                <div id={`guide-${g.id}`} hidden={!open} className="px-4 pb-4">
                  <ol className="list-decimal space-y-1 pl-5 text-[15px] text-body">
                    {g.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <Link href={g.href} className={cn(btnOutline("sm"), "mt-3")}>
                    {g.cta} <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-3 rounded-[var(--radius)] border border-line bg-white px-4 py-6 text-center">
          <p className="text-[15px]">No guides match “{query.trim()}”.</p>
          <p className="mt-1 text-sm text-muted">Try another word, or tell us what you need in the form below.</p>
        </div>
      )}
    </section>
  );
}

function ReportForm() {
  const [type, setType] = useState<string>(problemTypes[0]);
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState<Report | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const thanksRef = useRef<HTMLHeadingElement>(null);
  const groupId = useId();

  // Arriving at /help#report (header "Report a problem") opens straight on the form.
  useEffect(() => {
    const go = () => {
      if (window.location.hash === "#report") showSection("report");
    };
    const t = window.setTimeout(go, 50);
    window.addEventListener("hashchange", go);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("hashchange", go);
    };
  }, []);

  useEffect(() => {
    if (sent) thanksRef.current?.focus();
  }, [sent]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) {
      setError("Add a short summary so we know what happened.");
      return;
    }
    const r: Report = { id: `PS-${Math.floor(1000 + Math.random() * 9000)}`, type, summary: summary.trim(), at: Date.now() };
    setReports((list) => [r, ...list]);
    setSent(r);
    setSummary("");
    setDetails("");
    setError("");
  }

  function another() {
    setSent(null);
    setType(problemTypes[0]);
    window.setTimeout(() => sectionRef.current?.querySelector<HTMLElement>("[data-first-field]")?.focus(), 0);
  }

  return (
    <section id="report" ref={sectionRef} aria-labelledby="report-h" className="scroll-mt-24 space-y-4">
      <div className={cn("rounded-[var(--radius)] border border-line bg-white p-5 sm:p-6")}>
        {sent ? (
          <div className="text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-peach text-gold-text">
              <Check aria-hidden="true" className="size-6" strokeWidth={3} />
            </span>
            <h2 id="report-h" ref={thanksRef} tabIndex={-1} className="mt-3 text-xl focus:outline-none">
              Thanks, we&apos;ve got it
            </h2>
            <p className="mt-1 text-[15px] text-body">
              Your reference is <strong>{sent.id}</strong>. We usually reply by email within one working day.
            </p>
            <p className="mt-1 text-sm text-muted">This is a demo, so nothing was actually sent.</p>
            <button type="button" className={cn(btnOutline("md"), "mt-4")} onClick={another}>
              Report something else
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="report-h" className="text-xl">
              Report a problem
            </h2>
            <p className="mt-1 text-sm text-muted">Tell us what went wrong. We&apos;ll include the page you were on so we can fix it faster.</p>

            <fieldset className="mt-4">
              <legend id={groupId} className={label}>
                What kind of problem?
              </legend>
              <div className="flex flex-wrap gap-2">
                {problemTypes.map((t) => (
                  <label
                    key={t}
                    className={cn(
                      "ps-press inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border px-3.5 py-2 text-sm font-medium text-ink",
                      "has-focus-visible:ring-2 has-focus-visible:ring-gold has-focus-visible:ring-offset-2",
                      type === t ? "border-line bg-peach/70" : "border-line bg-white hover:border-rule",
                    )}
                  >
                    <input type="radio" name="problem-type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" data-first-field={type === t ? "" : undefined} />
                    {type === t ? <Check aria-hidden="true" className="size-3.5 text-gold-text" strokeWidth={3} /> : null}
                    {t}
                  </label>
                ))}
              </div>
            </fieldset>

            <TextField
              className="mt-4"
              label="Summary"
              placeholder="For example: the save button doesn't work"
              maxLength={120}
              value={summary}
              error={error}
              onChange={(e) => {
                setSummary(e.target.value);
                if (error) setError("");
              }}
            />

            <div className="mt-4">
              <label htmlFor="report-details" className={label}>
                What happened? <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea
                id="report-details"
                rows={4}
                maxLength={2000}
                className={textarea}
                placeholder="What were you trying to do, and what went wrong?"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>

            <button type="submit" className={cn(btnGold("md"), "mt-5 w-full sm:w-auto")}>
              Send report
            </button>
            <p className="mt-2 text-[13px] text-muted">Demo: nothing is sent.</p>
          </form>
        )}
      </div>

      {reports.length ? (
        <div>
          <h3 className="text-base font-semibold">Your reports</h3>
          <ul className="mt-2 divide-y divide-line rounded-[var(--radius)] border border-line bg-white">
            {reports.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{r.summary}</span>
                  <span className="block text-sm text-muted">
                    {r.id} · {r.type}
                  </span>
                </span>
                <Chip tone="gold">Received</Chip>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

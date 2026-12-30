"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, BookOpen, Bug, Check, ChevronDown, Clock, DatabaseZap, LayoutGrid, Lightbulb, MessageSquare, RotateCcw, Send, TriangleAlert, type LucideIcon } from "lucide-react";
import { Chip, TextField } from "@/components/app/controls";
import { guideLink, guideMatches, guides, guideTopics, type GuideTopic } from "@/content/guides";
import { MAIN_PROPERTY } from "@/lib/app-store";
import { btnGold, btnOutline, cn, focusRing, label, textarea } from "@/lib/ui";
import { AppShell } from "../app-shell";
import { FilterBar, IconTile, SearchBox, SectionTitle, Tabs } from "../kit";
import { PageSkeleton } from "../skeletons";

export function HelpPage() {
  return (
    <AppShell title="Help" skeleton={<PageSkeleton />}>
      {(s) => <HelpBody propertyId={s.activePropertyId || MAIN_PROPERTY} />}
    </AppShell>
  );
}

const problemTypes = ["Something's broken", "Wrong data", "Slow or not responding", "Suggestion"] as const;
const problemIcon: Record<string, LucideIcon> = { "Something's broken": TriangleAlert, "Wrong data": DatabaseZap, "Slow or not responding": Clock, Suggestion: Lightbulb };

type Report = { id: string; type: string; summary: string; at: number };

function HelpBody({ propertyId }: { propertyId: string }) {
  return (
    <div className="space-y-8">
      <ul className="grid gap-3 sm:grid-cols-3">
        <HelpCard href="#guides" icon={BookOpen} title="Browse guides" text="Short how-tos for each part of Propsights." />
        <HelpCard href="#report" icon={Bug} title="Report a problem" text="Something broken, wrong or slow? Tell us." />
        <HelpCard href="/messages" icon={MessageSquare} title="Talk to our team" text="Send us a message in Messages." />
      </ul>

      <Guides propertyId={propertyId} />
      <ReportForm />
    </div>
  );
}

function HelpCard({ href, icon, title, text }: { href: string; icon: LucideIcon; title: string; text: string }) {
  const onClick = (e: React.MouseEvent) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, "", href);
    showSection(href.slice(1));
  };
  return (
    <li>
      <Link href={href} onClick={onClick} className={cn("ps-press flex h-full items-center gap-4 rounded-2xl border border-line bg-white p-4 hover:border-gold sm:p-5", focusRing)}>
        <IconTile icon={icon} size="lg" />
        <span className="min-w-0">
          <span className="block font-display text-lg leading-tight text-ink">{title}</span>
          <span className="mt-1 block text-[13px] text-muted">{text}</span>
        </span>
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

function Guides({ propertyId }: { propertyId: string }) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const [topic, setTopic] = useState<"all" | GuideTopic>("all");
  const count = (t: "all" | GuideTopic) => guides.filter((g) => t === "all" || g.topic === t).length;
  const shown = guides.filter((g) => (topic === "all" || g.topic === topic) && (!q || guideMatches(g, q)));
  const clear = () => {
    setQuery("");
    setTopic("all");
  };

  return (
    <section id="guides" aria-labelledby="guides-h" className="scroll-mt-24">
      <h2 id="guides-h" className="text-2xl font-medium">
        Guides
      </h2>
      <div className="mt-3">
        <Tabs
          label="Guide topic"
          value={topic}
          onChange={setTopic}
          options={[
            { id: "all", label: "All", icon: LayoutGrid, count: count("all") },
            ...guideTopics.map((t) => ({ ...t, count: count(t.id) })),
          ]}
        />
      </div>
      <div className="mt-3">
        <FilterBar label="Find a guide" shown={shown.length} total={guides.length} onClear={q || topic !== "all" ? clear : undefined}>
          <SearchBox label="Search guides" placeholder="Search guides, for example “accountant”" value={query} onChange={setQuery} focusTarget />
        </FilterBar>
      </div>
      {shown.length ? (
        <ul className={cn("mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white")}>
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
                    className={cn("flex w-full items-center gap-3.5 px-5 py-4 text-left font-sans font-normal hover:bg-card", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0")}
                  >
                    <IconTile icon={g.icon} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">{g.title}</span>
                      <span className="block text-xs text-muted">{g.summary}</span>
                    </span>
                    <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-muted transition-transform motion-reduce:transition-none", open && "rotate-180")} />
                  </button>
                </h3>
                <div id={`guide-${g.id}`} hidden={!open} className="pb-5 pl-[74px] pr-5">
                  <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
                    {g.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <Link href={guideLink(g.href, propertyId)} className={cn(btnOutline("sm"), "mt-3")}>
                    {g.cta} <ArrowRight aria-hidden="true" className="ps-arrow size-4" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-3 rounded-2xl border border-line bg-white px-4 py-8 text-center">
          <p className="text-sm">No guides match “{query.trim()}”.</p>
          <p className="mt-1 text-xs text-muted">Try another word, or tell us what you need in the form below.</p>
          <button type="button" className={cn(btnOutline("sm"), "mt-3")} onClick={clear}>
            <RotateCcw aria-hidden="true" className="size-3.5" /> Clear filters
          </button>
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
      <div className={cn("rounded-2xl border border-line bg-white p-5 sm:p-7")}>
        {sent ? (
          <div className="text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-peach text-gold-text">
              <Check aria-hidden="true" className="size-6" strokeWidth={3} />
            </span>
            <h2 id="report-h" ref={thanksRef} tabIndex={-1} className="mt-3 text-xl font-medium focus:outline-none">
              Thanks, we&apos;ve got it
            </h2>
            <p className="mt-1 text-sm text-muted">
              Your reference is <strong>{sent.id}</strong>. We usually reply by email within one working day.
            </p>
            <p className="mt-1 text-xs text-muted">This is a demo, so nothing was actually sent.</p>
            <button type="button" className={cn(btnOutline("md"), "mt-4")} onClick={another}>
              <RotateCcw aria-hidden="true" className="size-4" /> Report something else
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <SectionTitle icon={Bug} id="report-h" title="Report a problem" />
            <p className="mt-2 text-sm text-muted">Tell us what went wrong. We&apos;ll include the page you were on so we can fix it faster.</p>

            <fieldset className="mt-4">
              <legend id={groupId} className={label}>
                What kind of problem?
              </legend>
              <div className="flex flex-wrap gap-2">
                {problemTypes.map((t) => {
                  const Icon = problemIcon[t];
                  return (
                  <label
                    key={t}
                    className={cn(
                      "ps-press inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border px-3.5 py-2 text-sm font-medium text-ink",
                      "has-focus-visible:ring-2 has-focus-visible:ring-gold has-focus-visible:ring-offset-2",
                      type === t ? "border-line bg-peach/70" : "border-line bg-white hover:border-rule",
                    )}
                  >
                    <input type="radio" name="problem-type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" data-first-field={type === t ? "" : undefined} />
                    <Icon aria-hidden="true" className={cn("size-4", type === t ? "text-gold-text" : "text-muted")} />
                    {t}
                    {type === t ? <Check aria-hidden="true" className="size-3.5 text-gold-text" strokeWidth={3} /> : null}
                  </label>
                  );
                })}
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
              <Send aria-hidden="true" className="size-4" /> Send report
            </button>
            <p className="mt-2 text-[11px] text-muted">Demo: nothing is sent.</p>
          </form>
        )}
      </div>

      {reports.length ? (
        <div>
          <h3 className="text-lg font-medium">Your reports</h3>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-white">
            {reports.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{r.summary}</span>
                  <span className="block text-xs text-muted">
                    {r.id}, {r.type}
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Circle, Copy } from "lucide-react";
import { Logo } from "@/components/logo";
import { intentions } from "@/content/onboarding";
import { addressLine, firstName, formatMoney, ownRecords, useApp, type AppState } from "@/lib/app-store";
import { btnGold, btnOutline, cn, panel } from "@/lib/ui";
import { CenterSkeleton } from "./skeletons";

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** Everything the user did in setup, so they can see it all landed (staging listed only 3 things). */
export function summary(s: AppState) {
  const p = s.property;
  return [
    { done: !!p, title: "Property added", detail: p ? `${addressLine(p)} · ${p.type}, ${p.beds} bed, ${p.baths} bath · your estimate ${formatMoney(p.value, p.country)}` : "" , step: 3 },
    { done: !!s.intention, title: "Your intention", detail: intentions.find((i) => i.id === s.intention)?.title ?? "", step: 1 },
    { done: s.goals.length > 0, title: "Goals", detail: plural(s.goals.length, "goal") + " chosen", step: 2 },
    { done: !!s.profile.name, title: "Profile", detail: s.profile.name + (s.profile.phone ? ` · ${s.profile.dial} ${s.profile.phone}` : ""), step: 4 },
    { done: s.accountant.invited, title: "Accountant invited", detail: s.accountant.invited ? `${s.accountant.name} (${s.accountant.email})` : "", step: 5 },
    {
      done: s.documents.length + s.photos.length > 0,
      title: "Documents and photos",
      detail: `${plural(s.documents.length, "document")}, ${plural(s.photos.length, "photo")}`,
      href: "/properties/main/documents",
    },
    {
      done: s.compliance.length + s.tasks.length + s.issues.length > 0,
      title: "Checks, tasks and repairs",
      detail: `${plural(s.compliance.length, "safety check")}, ${plural(s.tasks.length, "task")}, ${plural(s.issues.length, "repair")}`,
      href: "/properties/main",
    },
    { done: s.intelligence.on, title: "Area intelligence", detail: s.intelligence.on ? `${s.intelligence.frequency} updates on ${plural(s.intelligence.topics.length, "topic")}` : "", step: 7 },
    { done: s.connected.length > 0, title: "Connected accounts", detail: s.connected.join(", "), href: "/integrations" },
  ];
}

export function SetupDone() {
  const s = useApp();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!s) return;
    if (!s.session) router.replace("/login");
    else if (!s.setupDone) router.replace(`/onboarding/${s.step}`);
  }, [s, router]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  if (!s || !s.session || !s.setupDone) return <CenterSkeleton />;

  const rows = summary(ownRecords(s));
  const link = "https://propsights.io/signup?ref=DEMO123";

  return (
    <div className="min-h-dvh bg-card">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[880px] items-center px-5 sm:px-8">
          <Logo href="/dashboard" size="sm" />
        </div>
      </header>

      {/* Top-aligned on purpose: a centred flex column clipped staging's heading on short screens. */}
      <main id="main" className="mx-auto max-w-[880px] px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        <span className="flex size-12 items-center justify-center rounded-full bg-success text-white">
          <Check aria-hidden="true" className="size-6" strokeWidth={3} />
        </span>
        <h1 className="mt-5 text-[clamp(2rem,4.5vw,3rem)] leading-tight">You&apos;re all set, {firstName(s)}.</h1>
        <p className="mt-3 max-w-xl text-[17px] text-body">Your property is live and Propsights is already watching it for you.</p>

        {/* The one action, right under the high point and above the fold on phones (thumb-reachable, full width). */}
        <Link href="/dashboard" className={cn(btnGold("lg"), "mt-7 w-full sm:w-auto")}>
          Go to my dashboard
        </Link>

        <h2 className="mt-12 font-sans text-base font-semibold tracking-normal">Everything you added</h2>
        <p className="mt-1 text-sm text-muted">You can change any of it later from your dashboard.</p>

        <ul className={cn(panel, "mt-4 divide-y divide-line")}>
          {rows.map((r) => (
            <li key={r.title} className="flex items-start gap-3 px-5 py-4">
              {r.done ? (
                <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success-text" strokeWidth={2.5} />
              ) : (
                <Circle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-rule" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{r.title}</span>
                <span className="block text-sm text-muted">{r.done ? r.detail : "Not added yet. You can do this later."}</span>
              </span>
              {!r.done ? (
                <Link href={r.href ?? `/onboarding/${r.step}`} className="text-sm font-semibold text-gold-text underline-offset-4 hover:underline">
                  Add<span className="sr-only"> {r.title.toLowerCase()}</span>
                </Link>
              ) : null}
            </li>
          ))}
        </ul>


        <section aria-labelledby="invite-h" className={cn(panel, "mt-12 p-5 sm:p-6")}>
          <h2 id="invite-h" className="text-xl">
            Know another busy owner?
          </h2>
          <p className="mt-1 text-[15px] text-muted">Invite a friend. You both get 200 AI questions free.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input readOnly aria-label="Your invite link" value={link} className="h-11 flex-1 rounded-[var(--radius)] border border-line bg-card px-3.5 text-[15px] text-body" />
            <button
              type="button"
              className={btnOutline("md")}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                } catch {}
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <p role="status" className="sr-only">
            {copied ? "Link copied" : ""}
          </p>
        </section>
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { brand, enterprise, plans, taxNote, yearly } from "@/content/site";
import { btnGold, btnOutline, cn } from "@/lib/ui";

type Billing = "yearly" | "quarterly";
const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });

export function PlanCards() {
  const [billing, setBilling] = useState<Billing>("yearly");

  return (
    <div>
      <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full border border-line bg-white p-1">
        {(["yearly", "quarterly"] as const).map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={billing === b}
            onClick={() => setBilling(b)}
            className={cn(
              "h-11 rounded-[var(--radius)] px-5 text-sm font-semibold transition-[background-color,color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
              billing === b ? "bg-ink text-white" : "text-muted hover:text-ink",
            )}
          >
            {b === "yearly" ? (
              <>
                Yearly <span className={billing === b ? "text-gold" : "text-gold-text"}>save 20%</span>
              </>
            ) : (
              "Quarterly"
            )}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">{taxNote}</p>

      <ul className="mt-10 grid gap-6 lg:grid-cols-3">
        {plans.map((p) => {
          const perMonth = billing === "yearly" ? yearly(p.quarterly) / 12 : p.quarterly / 3;
          const billed = billing === "yearly" ? `${money.format(yearly(p.quarterly))} billed yearly` : `${money.format(p.quarterly)} billed every quarter`;
          return (
            <li
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-[var(--radius)] border bg-white p-7",
                p.popular ? "border-ink shadow-[0_18px_40px_-24px_rgba(27,31,38,0.45)]" : "border-line",
              )}
            >
              {p.popular ? (
                <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">Most popular</span>
              ) : null}
              <h2 className="text-2xl font-bold">{p.name}</h2>
              <p className="mt-1 min-h-12 text-muted">{p.forWho}</p>
              <p className="mt-6 flex items-baseline gap-1">
                <span className="font-display text-5xl font-bold tabular-nums tracking-tight">{whole.format(Math.round(perMonth))}</span>
                <span className="text-muted">/ month</span>
              </p>
              <p className="mt-1 text-sm tabular-nums text-muted" aria-live="polite">
                {billed}
              </p>
              <Link href="/signup" className={cn("mt-7", p.popular ? btnGold("md") : btnOutline("md"))}>
                Start free trial
              </Link>
              <p className="mt-6 border-t border-line pt-6 font-semibold">{p.properties}</p>
              <ul className="mt-4 space-y-3">
                {p.highlights.map((h) => (
                  <li key={h} className="flex gap-3 text-[15px]">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                    {h}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-sand p-7 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold">
            {enterprise.name}
          </h2>
          <p className="mt-1 font-semibold">{enterprise.forWho}</p>
          <p className="mt-1 text-muted">{enterprise.text}</p>
        </div>
        <div className="flex flex-col items-start gap-1 md:items-end">
          <a href={`mailto:${brand.salesEmail}?subject=Propsights%20Enterprise`} className={btnOutline("md")}>
            {enterprise.cta}
          </a>
          <span className="text-sm text-muted">{brand.salesEmail}</span>
        </div>
      </div>
    </div>
  );
}

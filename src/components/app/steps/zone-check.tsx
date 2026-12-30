"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Flame, Radar, Waves, Wind } from "lucide-react";
import { Spinner } from "@/components/forms/field";
import { zonesFor, type ZoneRisk } from "@/content/zones";
import type { Property } from "@/lib/app-store";
import { btnOutline, cn, link, panel } from "@/lib/ui";

const icons = {
  flood: <Waves aria-hidden="true" className="size-5" />,
  hurricane: <Wind aria-hidden="true" className="size-5" />,
  wildfire: <Flame aria-hidden="true" className="size-5" />,
};

/** Theme colours only (owner). The word always says the level, so colour is never the only sign. */
const tone: Record<ZoneRisk, string> = {
  High: "bg-gold text-ink",
  Medium: "bg-peach text-gold-text",
  Low: "bg-card text-body",
};

/**
 * Step 3, US properties only (owner, 22 Dec 2026): one button that shows if the address is in a flood or other danger zone.
 * Give it a `key` made from the address, so an old result never stays beside a changed address.
 */
export function ZoneCheck({ p }: { p: Property }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function detect() {
    if (!p.street.trim() || !p.suburb.trim() || !p.state || !/^\d{5}$/.test(p.postcode)) return setError("Fill in the full address first.");
    setError("");
    setState("busy");
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(() => setState("done"), quick ? 300 : 1400);
  }

  const found = state === "done" ? zonesFor(p) : null;

  return (
    <section aria-labelledby="zone-h" className={cn(panel, "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h2 id="zone-h" className="font-sans text-base font-semibold tracking-normal text-ink">
            Is it in a danger zone?
          </h2>
          <p className="mt-0.5 text-sm text-muted">Check flood, hurricane and wildfire risk for this address.</p>
        </div>
        <button type="button" className={btnOutline("md")} disabled={state === "busy"} onClick={detect}>
          {state === "busy" ? <Spinner /> : <Radar aria-hidden="true" className="size-4 text-gold-text" />}
          {state === "busy" ? "Checking…" : state === "done" ? "Check again" : "Detect zone"}
        </button>
      </div>

      <div aria-live="polite">
        {error ? <p className="mt-3 text-sm font-medium text-danger">{error}</p> : null}

        {found ? (
          <div className="ps-step-in mt-4 border-t border-line pt-4">
            <p className="text-base font-semibold text-ink">{found.headline}</p>
            <p className="mt-0.5 text-sm text-body">{found.text}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-3">
              {found.risks.map((r) => (
                <li key={r.id} className="flex items-center gap-2.5 rounded-[var(--radius)] border border-line px-3 py-2.5">
                  <span className="text-ink">{icons[r.id]}</span>
                  <span className="min-w-0 flex-1 text-[15px] text-ink">{r.label}</span>
                  <span className={cn("rounded-[var(--radius)] px-2 py-0.5 text-xs font-semibold", tone[r.level])}>{r.level}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {state === "done" && !found ? (
          <p className="ps-step-in mt-4 border-t border-line pt-4 text-[15px] text-body">
            We don&apos;t have zone data for this address yet. You can look it up on the official flood map.
          </p>
        ) : null}

        {state === "done" ? (
          <p className="mt-3 text-sm text-muted">
            {found ? "Sample result for this demo. " : null}
            <a href="https://msc.fema.gov/portal/search" target="_blank" rel="noopener noreferrer" className={cn(link, "inline-flex items-center gap-1")}>
              Open the FEMA flood map
              <ExternalLink aria-hidden="true" className="size-3.5" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        ) : null}
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { PlansSkeleton } from "@/components/skeleton";
import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { billingFaq, compareRows, enterprise, plans, referral } from "@/content/site";
import { btnOutline, container, h2 } from "@/lib/ui";
import { Suspense } from "react";
import { Delayed } from "@/lib/demo";
import { PlanCards } from "@/components/pricing/plan-cards";

export const metadata: Metadata = { title: "Plans" };

const columns = [...plans.map((p) => p.name), enterprise.name];

function PricingPageContent() {
  return (
    <>
      <section className="border-b border-line">
        <div className={`${container} py-12 sm:py-20`}>
          <p className="text-[15px] font-semibold text-gold-text">Plans</p>
          <h1 className="mt-3 max-w-3xl text-[clamp(2.1rem,5vw,3.75rem)] font-bold leading-[1.05]">A plan that grows with your portfolio.</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted sm:text-xl">
            Every plan starts with a free trial. You&rsquo;re never moved to a paid plan automatically.
          </p>
          <div className="mt-10">
            <Suspense fallback={<PlansSkeleton />}>
              <Delayed ms={500}>
                <PlanCards />
              </Delayed>
            </Suspense>
          </div>
        </div>
      </section>

      <section className={`${container} py-12 sm:py-16`}>
        <details className="group rounded-[var(--radius)] border border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 text-xl font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold [&::-webkit-details-marker]:hidden">
            Compare all features
            <span aria-hidden="true" className="text-2xl font-normal text-muted transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <thead className="bg-sand">
                <tr>
                  <th scope="col" className="sticky left-0 z-10 min-w-[11rem] bg-sand px-3 py-3.5 font-semibold sm:px-5">Feature</th>
                  {columns.map((c) => (
                    <th key={c} scope="col" className="px-3 py-3.5 text-center font-semibold sm:px-4">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {compareRows.map((r) => (
                  <tr key={r.feature}>
                    <th scope="row" className="sticky left-0 z-10 min-w-[11rem] bg-white px-3 py-3.5 font-medium sm:px-5">{r.feature}</th>
                    {r.values.map((v, i) => (
                      <td key={columns[i]} className="px-3 py-3.5 text-center text-muted sm:px-4">
                        {v === true ? (
                          <>
                            <Check aria-hidden="true" className="mx-auto size-5 text-success" />
                            <span className="sr-only">Included</span>
                          </>
                        ) : v === false ? (
                          <>
                            <Minus aria-hidden="true" className="mx-auto size-4 text-muted/50" />
                            <span className="sr-only">Not included</span>
                          </>
                        ) : (
                          <span className="text-sm">{v}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <section className="bg-sand">
        <div className={`${container} grid gap-8 py-12 sm:py-20 lg:grid-cols-[1fr_2fr]`}>
          <h2 className={h2}>Billing questions</h2>
          <div className="divide-y divide-line border-y border-line">
            {billingFaq.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-xl font-normal text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[65ch] text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className={`${container} flex flex-col gap-5 py-12 sm:py-16 md:flex-row md:items-center md:justify-between`}>
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Not sure which plan fits?</h2>
            <p className="mt-2 text-lg text-muted">Book a 15-minute walkthrough tailored to your portfolio. {referral}.</p>
          </div>
          <Link href="/demo" className={btnOutline("lg")}>
            Book a demo
          </Link>
        </div>
      </section>
    </>
  );
}

export default function PricingPage() {
  return <PricingPageContent />;
}

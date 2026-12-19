import Link from "next/link";
import { btnGold, container } from "@/lib/ui";

/** Closing band used on inner pages. Holds the page's single gold button. */
export function CtaBand({ title = "Start your free trial today.", note = "Full features. No card required." }: { title?: string; note?: string }) {
  return (
    <section className="bg-sand">
      <div className={`${container} flex flex-col gap-6 py-12 sm:py-16 md:flex-row md:items-center md:justify-between`}>
        <div>
          <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
          <p className="mt-2 text-lg text-muted">{note}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/signup" className={btnGold("lg")}>
            Start free trial
          </Link>
          <Link href="/demo" className="inline-flex h-11 items-center font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            Book a demo
          </Link>
        </div>
      </div>
    </section>
  );
}

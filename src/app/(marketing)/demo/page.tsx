import type { Metadata } from "next";
import { Check } from "lucide-react";
import { container } from "@/lib/ui";
import { DemoForm } from "@/components/forms/demo-form";
import { Illustration } from "@/components/illustration";

export const metadata: Metadata = { title: "Book a demo" };

const points = ["A 15-minute walkthrough tailored to your portfolio, plus an instant video preview", "See how Record, Research and Remind work on real examples", "Get answers on pricing, data and setup"];

export default function DemoPage() {
  return (
    <section className="bg-sand">
      <div className={`${container} grid gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:items-start`}>
        <div className="lg:pt-6">
          <p className="text-[15px] font-semibold text-gold-text">Book a demo</p>
          <h1 className="mt-3 text-[clamp(2.4rem,5vw,3.5rem)] font-bold leading-[1.05]">See Propsights in action.</h1>
          <ul className="mt-8 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-lg">
                <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-success" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-10 hidden max-w-[360px] sm:block">
            <Illustration name="demo" sizes="360px" />
          </div>
        </div>
        <DemoForm />
      </div>
    </section>
  );
}

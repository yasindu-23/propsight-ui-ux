import type { Metadata } from "next";
import { SecuritySkeleton } from "@/components/skeleton";
import { ShieldCheck, TriangleAlert } from "lucide-react";
import { commitments, dataFacts, doNotUpload, subprocessors } from "@/content/site";
import { container, h2, link } from "@/lib/ui";
import { privacyEmail } from "@/content/site";
import { Suspense } from "react";
import { Delayed } from "@/lib/demo";
import { PageIntro } from "@/components/page-intro";
import { CtaBand } from "@/components/cta-band";

export const metadata: Metadata = { title: "Security & privacy" };

async function SecurityPageContent() {
  return (
    <>

      <section>
        <div className={`${container} py-12 sm:py-20`}>
          <h2 className={h2}>Our commitments</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {commitments.map((c) => (
              <li key={c.title} className="border-t-2 border-ink pt-5">
                <ShieldCheck aria-hidden="true" className="size-6 text-success" />
                <h3 className="mt-4 text-lg font-bold">{c.title}</h3>
                <p className="mt-1.5 text-muted">{c.text}</p>
              </li>
            ))}
          </ul>

          <h2 className={`${h2} mt-16 sm:mt-20`}>How your data is handled</h2>
          <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {dataFacts.map((d) => (
              <div key={d.title} className="flex gap-4 rounded-[var(--radius)] bg-sand p-5">
                <div>
                  <dt className="font-bold">{d.title}</dt>
                  <dd className="mt-1 text-muted">{d.text}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="subprocessors" className="border-t border-line">
        <div className={`${container} py-16 sm:py-20`}>
          <h2 className={h2}>Services we use</h2>
          <p className="mt-2 text-lg text-muted">
            The companies that help run Propsights (legally called subprocessors), and where your data goes. Ones marked &ldquo;If connected&rdquo; are only used when you connect them.
          </p>
          <div className="mt-8 overflow-x-auto rounded-[var(--radius)] border border-line">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="bg-sand">
                <tr>
                  <th scope="col" className="sticky left-0 z-10 min-w-[9rem] bg-sand px-4 py-3.5 font-semibold sm:px-5">Provider</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Purpose</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {subprocessors.map((s) => (
                  <tr key={s.name}>
                    <th scope="row" className="sticky left-0 z-10 min-w-[9rem] bg-white px-4 py-4 font-semibold sm:px-5" translate="no">
                      {s.name}
                      {s.optional ? <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-xs font-medium text-muted">If connected</span> : null}
                    </th>
                    <td className="px-5 py-4 text-muted">{s.purpose}</td>
                    <td className="px-5 py-4 text-muted">{s.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-12 flex gap-4 rounded-[var(--radius)] border border-warning/40 bg-warning/5 p-6">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-warning" />
            <div>
              <h3 className="font-bold">Please don&rsquo;t upload</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                {doNotUpload.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-8 text-muted">
            Privacy questions? Email{" "}
            <a href={`mailto:${privacyEmail}`} className={link}>
              {privacyEmail}
            </a>
            .
          </p>
        </div>
      </section>
      <CtaBand title="Ready when you are." />
    </>
  );
}

export default function SecurityPage() {
  return (
    <>
      <PageIntro illustration="security" kicker="Security & privacy" title="Your property data stays yours.">
        Your data is never sold or used to train AI. It&rsquo;s stored in Australia or the US, and you can download or delete it at any time.
      </PageIntro>
      <Suspense fallback={<SecuritySkeleton />}>
      <Delayed>
        <SecurityPageContent />
      </Delayed>
    </Suspense>
    </>
  );
}

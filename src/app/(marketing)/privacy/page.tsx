import type { Metadata } from "next";
import { legalSections } from "@/content/site";
import { container } from "@/lib/ui";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <>
      <PageIntro title="Privacy policy">This is a placeholder in the frontend demo. The full text is on the live site.</PageIntro>
      <section className={`${container} py-14`}>
        <ol className="max-w-2xl list-decimal space-y-3 pl-6 text-lg marker:font-semibold marker:text-muted">
          {legalSections.privacy.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>
    </>
  );
}

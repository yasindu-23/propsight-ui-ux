import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WizardSkeleton } from "@/components/app/skeletons";
import { OnboardingStep } from "@/components/app/steps/step-router";
import { steps } from "@/content/onboarding";

type Props = { params: Promise<{ step: string }> };

export function generateStaticParams() {
  return steps.map((s) => ({ step: String(s.n) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { step } = await params;
  const s = steps[Number(step) - 1];
  return { title: s ? `${s.title} · Setup` : "Setup" };
}

/** Reads the step number inside Suspense so navigation between steps stays instant. */
async function Step({ params }: Props) {
  const { step } = await params;
  const n = Number(step);
  if (!Number.isInteger(n) || n < 1 || n > steps.length) notFound();
  return <OnboardingStep n={n} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<WizardSkeleton />}>
      <Step params={params} />
    </Suspense>
  );
}

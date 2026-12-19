"use client";

import { StepGate } from "@/components/app/wizard-shell";
import { StepAiReport } from "./ai-report";
import { StepAccountant, StepAddToProperty, StepConnect, StepIntelligence } from "./optional-steps";
import { StepGoals, StepIntention, StepProfile, StepProperty } from "./required-steps";

const views = [StepIntention, StepGoals, StepProperty, StepProfile, StepAccountant, StepAddToProperty, StepConnect, StepIntelligence, StepAiReport];

export function OnboardingStep({ n }: { n: number }) {
  const View = views[n - 1];
  return <StepGate n={n}>{(s) => <View s={s} />}</StepGate>;
}

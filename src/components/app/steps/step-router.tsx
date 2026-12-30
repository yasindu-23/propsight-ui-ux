"use client";

import { StepGate } from "@/components/app/wizard-shell";
import { StepAccountant, StepHeard, StepIntelligence } from "./optional-steps";
import { StepGoals, StepIntention, StepProfile, StepProperty } from "./required-steps";

const views = [StepIntention, StepGoals, StepProperty, StepProfile, StepAccountant, StepHeard, StepIntelligence];

export function OnboardingStep({ n }: { n: number }) {
  const View = views[n - 1];
  return <StepGate n={n}>{(s) => <View s={s} />}</StepGate>;
}

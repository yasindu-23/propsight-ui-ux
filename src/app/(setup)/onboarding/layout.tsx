import { OnboardingFrame } from "@/components/app/wizard-shell";

/** Keeps the step row mounted across steps, so only the form below changes. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <OnboardingFrame>{children}</OnboardingFrame>;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/components/forms/signup-form";
import { AuthFormSkeleton } from "@/components/skeleton";
import { Delayed } from "@/lib/demo";

export const metadata: Metadata = { title: "Start your free trial" };

export default function Page() {
  return (
    <Suspense fallback={<AuthFormSkeleton variant="signup" />}>
      <Delayed ms={500}>
        <SignupForm />
      </Delayed>
    </Suspense>
  );
}

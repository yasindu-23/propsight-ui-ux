import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/login-form";
import { AuthFormSkeleton } from "@/components/skeleton";
import { Delayed } from "@/lib/demo";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <Suspense fallback={<AuthFormSkeleton variant="login" />}>
      <Delayed ms={500}>
        <LoginForm />
      </Delayed>
    </Suspense>
  );
}

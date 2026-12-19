"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { accountExists, signUp } from "@/lib/app-store";
import { btnGold, cn, link } from "@/lib/ui";
import { Field, Spinner } from "./field";
import { GoogleButton, OrDivider } from "./google-button";

type Errors = Partial<Record<"email" | "password" | "agree", string>>;

export function SignupForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Errors = {};
    if (!/^\S+@\S+\.\S+$/.test(String(data.get("email") ?? "").trim())) next.email = "Enter an email like you@example.com.";
    if (String(data.get("password") ?? "").length < 8) next.password = "Use at least 8 characters.";
    if (!next.email && accountExists(String(data.get("email")).trim().toLowerCase()))
      next.email = "There is already an account for this email. Sign in instead.";
    if (!data.get("agree")) next.agree = "Accept the agreement and privacy policy to continue.";
    setErrors(next);
    const firstError = Object.keys(next)[0];
    if (firstError) {
      form.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }
    setState("sending");
    await new Promise((r) => setTimeout(r, 900)); // demo only
    signUp(String(data.get("email")).trim().toLowerCase());
    setState("done");
    setTimeout(() => router.push("/welcome"), 800);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Start your free trial.</h1>
      <p className="mt-1 text-[15px] text-muted">
        Full features, no card required. Have an account?{" "}
        <Link href="/login" className={link}>
          Sign in
        </Link>
      </p>

      <div className="mt-5">
        <GoogleButton label="Sign up with Google" />
      </div>
      <OrDivider />

      <form noValidate onSubmit={onSubmit} className="space-y-3.5">
        <Field label="Email" name="email" type="email" autoComplete="email" spellCheck={false} placeholder="you@example.com…" error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters…" error={errors.password} />
        <div>
          <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
            <input type="checkbox" name="agree" className="mt-0.5 size-4 shrink-0 accent-ink" aria-invalid={errors.agree ? true : undefined} />
            <span>
              I accept the{" "}
              <Link href="/terms" className={link}>
                Master Service Agreement
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className={link}>
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.agree ? <p className="mt-1 text-xs font-medium text-danger">{errors.agree}</p> : null}
        </div>
        <button type="submit" disabled={state !== "idle"} className={cn(btnGold("md"), "w-full")}>
          {state === "sending" ? (
            <>
              <Spinner /> Starting your trial…
            </>
          ) : state === "done" ? (
            "Trial started"
          ) : (
            "Start free trial"
          )}
        </button>
        <p role="status" aria-live="polite" className="text-center text-sm font-medium text-success-text empty:hidden">
          {state === "done" ? "Your free trial has started. Let's set up your account…" : ""}
        </p>
      </form>
    </div>
  );
}

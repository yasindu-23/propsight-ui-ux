"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { getState, homeFor, signIn } from "@/lib/app-store";
import { btnGold, cn, input, link } from "@/lib/ui";
import { Field, Spinner } from "./field";
import { GoogleButton, OrDivider } from "./google-button";

type Errors = Partial<Record<"email" | "password", string>>;

export function LoginForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [show, setShow] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Errors = {};
    if (!/^\S+@\S+\.\S+$/.test(String(data.get("email") ?? "").trim())) next.email = "Enter an email like you@example.com.";
    if (String(data.get("password") ?? "").length < 8) next.password = "Passwords have at least 8 characters. Check and try again.";
    setErrors(next);
    const firstError = Object.keys(next)[0];
    if (firstError) {
      form.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }
    setState("sending");
    await new Promise((r) => setTimeout(r, 900)); // demo only, no real auth
    signIn(String(data.get("email")).trim().toLowerCase());
    setState("done");
    setTimeout(() => router.push(homeFor(getState())), 700);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome back.</h1>
      <p className="mt-1 text-[15px] text-muted">
        New to Propsights?{" "}
        <Link href="/signup" className={link}>
          Start a free trial
        </Link>
      </p>

      <div className="mt-5">
        <GoogleButton label="Continue with Google" />
      </div>
      <OrDivider />

      <form noValidate onSubmit={onSubmit} className="space-y-3.5">
        <Field label="Email" name="email" type="email" autoComplete="email" spellCheck={false} placeholder="you@example.com…" error={errors.email} />
        <div className="relative">
          <Field
            label="Password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            error={errors.password}
            className={cn(input, "pr-12")}
            hint={
              <a href="#" className="py-1 text-sm font-semibold text-gold-text hover:underline">
                Forgot password?
              </a>
            }
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="absolute right-1 top-[30px] flex size-10 items-center justify-center rounded-md text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {show ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          </button>
        </div>

        <label className="flex cursor-pointer items-center gap-3 text-[15px]">
          <input type="checkbox" name="remember" className="size-4 accent-ink" />
          Keep me signed in
        </label>

        <button type="submit" disabled={state !== "idle"} className={cn(btnGold("md"), "w-full")}>
          {state === "sending" ? (
            <>
              <Spinner /> Signing in…
            </>
          ) : state === "done" ? (
            "Signed in"
          ) : (
            "Sign in"
          )}
        </button>
        <p role="status" aria-live="polite" className="text-center text-sm font-medium text-success-text empty:hidden">
          {state === "done" ? "Signed in. Taking you to your account…" : ""}
        </p>
      </form>
      <p className="mt-3 text-center text-xs text-muted">Demo only. Any email and an 8-character password will work.</p>
    </div>
  );
}

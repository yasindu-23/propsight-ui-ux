"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleCheck, Play } from "lucide-react";
import { demoRoles, portfolioSizes } from "@/content/site";
import { btnGold, cn, input, label, link } from "@/lib/ui";
import { Field, Spinner } from "./field";

type Errors = Partial<Record<"name" | "email" | "role" | "size", string>>;

export function DemoForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [firstName, setFirstName] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Errors = {};
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    if (!name) next.name = "Enter your name so we know who to expect.";
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter an email like you@example.com.";
    if (!data.get("role")) next.role = "Choose the option closest to your role.";
    if (!data.get("size")) next.size = "Choose how many properties you own.";
    setErrors(next);
    const firstError = Object.keys(next)[0];
    if (firstError) {
      form.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }
    setState("sending");
    await new Promise((r) => setTimeout(r, 900)); // demo only
    setFirstName(name.split(" ")[0]);
    setState("done");
  }

  if (state === "done") {
    return (
      <div role="status" aria-live="polite" className="rounded-[var(--radius)] border border-line bg-white p-8">
        <CircleCheck aria-hidden="true" className="size-10 text-success" />
        <h2 className="mt-5 text-2xl font-bold">Thanks, {firstName}. Your demo is requested.</h2>
        <p className="mt-2 text-muted">Watch the product walkthrough now. We&rsquo;ll be in touch to book your 15-minute session.</p>
        <div className="mt-6 flex aspect-video flex-col items-center justify-center gap-3 rounded-[var(--radius)] bg-ink text-white">
          <span className="flex size-14 items-center justify-center rounded-full bg-gold text-ink">
            <Play aria-hidden="true" className="ml-0.5 size-6 fill-current" />
          </span>
          <span className="font-semibold">Propsights Product Walkthrough</span>
          <span className="text-xs text-white/60">Video placeholder in this demo</span>
        </div>
        <Link href="/" className={`${link} mt-6 inline-block`}>
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5 rounded-[var(--radius)] border border-line bg-white p-7 sm:p-8">
      <Field label="Full name" name="name" autoComplete="name" placeholder="Alex Morgan…" error={errors.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" spellCheck={false} placeholder="you@example.com…" error={errors.email} />

      <div>
        <label htmlFor="role" className={label}>
          Your role
        </label>
        <select id="role" name="role" defaultValue="" className={cn(input, "bg-white")} aria-invalid={errors.role ? true : undefined} aria-describedby={errors.role ? "role-error" : undefined}>
          <option value="" disabled>
            Choose one
          </option>
          {demoRoles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {errors.role ? <p id="role-error" className="mt-1 text-xs font-medium text-danger">{errors.role}</p> : null}
      </div>

      <fieldset aria-describedby={errors.size ? "size-error" : undefined}>
        <legend className={label}>How many properties?</legend>
        <div className="grid grid-cols-3 gap-2">
          {portfolioSizes.map((s) => (
            <label
              key={s}
              className="flex cursor-pointer items-center justify-center rounded-[var(--radius)] border border-line px-2 py-3 text-center text-sm font-semibold has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold"
            >
              <input type="radio" name="size" value={s} className="sr-only" />
              {s.replace(" properties", "")}
            </label>
          ))}
        </div>
        {errors.size ? <p id="size-error" className="mt-1 text-xs font-medium text-danger">{errors.size}</p> : null}
      </fieldset>

      <div>
        <label htmlFor="goals" className={label}>
          What would you like to see? <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="goals" name="goals" rows={3} autoComplete="off" className={cn(input, "h-auto py-3")} placeholder="Tracking expenses for tax time…" />
      </div>

      <button type="submit" disabled={state === "sending"} className={cn(btnGold("lg"), "w-full")}>
        {state === "sending" ? (
          <>
            <Spinner /> Requesting…
          </>
        ) : (
          "Request demo & watch preview"
        )}
      </button>
      <p className="sr-only" aria-live="polite">
        {state === "sending" ? "Requesting demo…" : ""}
      </p>
    </form>
  );
}

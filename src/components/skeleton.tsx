import { cn, container } from "@/lib/ui";

/**
 * Loading skeletons. Each one copies the layout of the content it stands in for
 * (same containers, grids, spacing and sizes), so nothing jumps when the real content arrives.
 * Page titles and intros are not skeletons: they render straight away.
 */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton rounded-[var(--radius)]", className)}
    />
  );
}

/** Announces loading to screen readers and marks the area as busy. */
function Busy({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={className}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Two or three lines of body text. */
function Lines({ n = 2, className }: { n?: number; className?: string }) {
  const widths = ["w-full", "w-11/12", "w-3/5"];
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: n }, (_, i) => (
        <Skeleton
          key={i}
          className={cn("h-4", i === n - 1 ? "w-3/5" : widths[i])}
        />
      ))}
    </div>
  );
}

/** Same shape as <ArtRow>: picture panel beside a text block, alternating sides. */
function ArtRowSkeleton({
  flip = false,
  numbered = false,
  benefits = false,
}: {
  flip?: boolean;
  numbered?: boolean;
  benefits?: boolean;
}) {
  return (
    <div className="grid items-center gap-6 md:grid-cols-2 md:gap-12 lg:gap-16">
      <Skeleton
        className={cn(
          "aspect-[16/10] w-full rounded-[1.25rem]",
          flip && "md:order-2",
        )}
      />
      <div className="max-w-xl">
        {numbered ? <Skeleton className="mb-5 size-10 rounded-full" /> : null}
        <Skeleton className="h-8 w-3/5" />
        <Lines n={2} className="mt-4" />
        {benefits ? (
          <div className="mt-6 space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-40" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Same shape as a "border-top column": label, title, text. */
function ColumnSkeleton({ label = true }: { label?: boolean }) {
  return (
    <div className="border-t-2 border-line pt-5">
      {label ? <Skeleton className="mb-3 h-4 w-16" /> : null}
      <Skeleton className="h-6 w-4/5" />
      <Lines n={2} className="mt-3" />
    </div>
  );
}

/* ---------- Features ---------- */

export function FeaturesSkeleton() {
  return (
    <Busy label="Loading features…" className={`${container} pb-12 sm:pb-20`}>
      <div className="pt-12 sm:pt-20">
        <div className="border-b border-line pb-6 sm:pb-8">
          <Skeleton className="h-9 w-72 max-w-full sm:h-10" />
          <Lines n={2} className="mt-4 max-w-2xl" />
        </div>
        <div className="mt-10 space-y-14 sm:mt-14 sm:space-y-20">
          <ArtRowSkeleton benefits />
          <ArtRowSkeleton flip benefits />
        </div>
      </div>
    </Busy>
  );
}

/* ---------- How it works ---------- */

export function StepsSkeleton() {
  return (
    <Busy
      label="Loading steps…"
      className={`${container} space-y-16 py-12 sm:space-y-24 sm:py-20`}
    >
      <ArtRowSkeleton numbered />
      <ArtRowSkeleton numbered flip />
    </Busy>
  );
}

/* ---------- Why Propsights ---------- */

export function WhySkeleton() {
  return (
    <Busy label="Loading…">
      <div className={`${container} py-12 sm:py-20`}>
        <Skeleton className="h-9 w-[30rem] max-w-full lg:h-[3.25rem]" />
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {[0, 1, 2].map((i) => (
            <ColumnSkeleton key={i} />
          ))}
        </div>
      </div>
      <div className="bg-sand">
        <div className={`${container} py-12 sm:py-20`}>
          <Skeleton className="h-9 w-[26rem] max-w-full lg:h-[3.25rem]" />
          <Skeleton className="mt-4 h-5 w-full max-w-2xl" />
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <ColumnSkeleton key={i} label={false} />
            ))}
          </div>
        </div>
      </div>
    </Busy>
  );
}

/* ---------- Security ---------- */

export function SecuritySkeleton() {
  return (
    <Busy label="Loading…" className={`${container} py-12 sm:py-20`}>
      <Skeleton className="h-9 w-64 lg:h-[3.25rem]" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="border-t-2 border-line pt-5">
            <Skeleton className="size-6 rounded-full" />
            <Skeleton className="mt-4 h-6 w-3/4" />
            <Lines n={2} className="mt-3" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-16 h-9 w-96 max-w-full sm:mt-20 lg:h-[3.25rem]" />
      <div className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[var(--radius)] bg-sand p-5">
            <Skeleton className="h-5 w-40 bg-white/70" />
            <Lines n={2} className="mt-3" />
          </div>
        ))}
      </div>
    </Busy>
  );
}

/* ---------- Plans ---------- */

export function PlansSkeleton() {
  return (
    <Busy label="Loading plans…">
      {/* Yearly / Quarterly toggle and tax note */}
      <Skeleton className="h-[54px] w-60 rounded-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      {/* Three plan cards; the middle one is the highlighted plan */}
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              "rounded-[var(--radius)] border bg-white p-7",
              i === 1 ? "border-ink/30" : "border-line",
            )}
          >
            <Skeleton className="h-7 w-28" />
            <Skeleton className="mt-2 h-4 w-3/4" />
            <Skeleton className="mt-9 h-12 w-36" />
            <Skeleton className="mt-2 h-4 w-40" />
            <Skeleton className="mt-7 h-11 w-full" />
            <div className="mt-6 border-t border-line pt-6">
              <Skeleton className="h-5 w-36" />
              <div className="mt-4 space-y-3">
                {[0, 1, 2, 3].map((j) => (
                  <Skeleton key={j} className="h-4 w-5/6" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Enterprise strip */}
      <div className="mt-6 flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-sand p-7 md:flex-row md:items-center md:justify-between">
        <div className="w-full max-w-xl">
          <Skeleton className="h-6 w-32 bg-white/70" />
          <Skeleton className="mt-2 h-5 w-52 bg-white/70" />
          <Skeleton className="mt-2 h-4 w-full bg-white/70" />
        </div>
        <Skeleton className="h-11 w-32 bg-white/70" />
      </div>
    </Busy>
  );
}

/* ---------- Sign in / Start free trial ---------- */

export function AuthFormSkeleton({ variant }: { variant: "login" | "signup" }) {
  return (
    <Busy label="Loading…">
      <Skeleton className="h-8 w-52" />
      <Skeleton className="mt-1.5 h-5 w-64" />
      {variant === "signup" ? <Skeleton className="mt-1 h-5 w-16" /> : null}
      {/* Google button and "or use email" divider */}
      <Skeleton className="mt-5 h-11 w-full" />
      <div className="my-4 flex items-center gap-4">
        <span className="h-px flex-1 bg-line" />
        <Skeleton className="h-5 w-20" />
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="space-y-4">
        <div>
          <Skeleton className="h-5 w-12" />
          <Skeleton className="mt-1.5 h-11 w-full" />
        </div>
        <div>
          <div className="flex justify-between">
            <Skeleton className="h-5 w-20" />
            {variant === "login" ? <Skeleton className="h-5 w-28" /> : null}
          </div>
          <Skeleton className="mt-1.5 h-11 w-full" />
        </div>
        {/* Checkbox row: "Keep me signed in" or the agreement */}
        <div className="flex items-start gap-3">
          <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
          <div className="w-full space-y-1.5">
            <Skeleton
              className={cn("h-5", variant === "signup" ? "w-full" : "w-36")}
            />
            {variant === "signup" ? <Skeleton className="h-5 w-28" /> : null}
          </div>
        </div>
        <Skeleton className="h-11 w-full" />
      </div>
      {variant === "login" ? (
        <Skeleton className="mx-auto mt-4 h-4 w-72" />
      ) : null}
    </Busy>
  );
}

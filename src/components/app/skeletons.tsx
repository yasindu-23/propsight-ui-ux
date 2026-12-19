import { Skeleton } from "@/components/skeleton";

/**
 * App skeletons. Each copies the layout of the screen it stands in for, so nothing jumps
 * when the real content arrives (same rule as the marketing skeletons).
 */

function Busy({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function WizardSkeleton() {
  return (
    <Busy label="Loading your setup…" className="flex min-h-0 flex-1 flex-col bg-white">
      {/* Only the form area: the step row above belongs to the onboarding layout and stays put. */}
      <div className="mx-auto flex w-full max-w-[1200px] justify-center px-5 sm:px-8">
        <div className="w-full max-w-[680px] pt-4 sm:pt-5">
          <Skeleton className="h-10 w-80 max-w-full" />
          <Skeleton className="mt-3 h-5 w-full max-w-md" />
          <div className="mt-8 space-y-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[72px] w-full" />
            ))}
          </div>
        </div>
      </div>
    </Busy>
  );
}

function ShellFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-card">
      <div className="hidden w-[248px] shrink-0 border-r border-line bg-white p-5 lg:block">
        <Skeleton className="h-6 w-32" />
        <div className="mt-8 space-y-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-16 items-center justify-between border-b border-line bg-white px-5 sm:px-8">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="size-9 rounded-full" />
        </div>
        <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">{children}</div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <Busy label="Loading your dashboard…">
      <ShellFrame>
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="mt-3 h-5 w-56" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[118px] w-full rounded-[var(--radius)]" />
          ))}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-80 w-full rounded-[var(--radius)]" />
          <Skeleton className="h-80 w-full rounded-[var(--radius)]" />
        </div>
      </ShellFrame>
    </Busy>
  );
}

export function PageSkeleton() {
  return (
    <Busy label="Loading…">
      <ShellFrame>
        <Skeleton className="h-48 w-full rounded-[var(--radius)]" />
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-56 w-full rounded-[var(--radius)]" />
          <Skeleton className="h-56 w-full rounded-[var(--radius)]" />
        </div>
      </ShellFrame>
    </Busy>
  );
}

export function CenterSkeleton() {
  return (
    <Busy label="Loading…" className="flex min-h-dvh flex-col items-center bg-white px-5 pt-16">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="mt-12 h-56 w-full max-w-2xl rounded-[var(--radius)]" />
      <Skeleton className="mt-6 h-10 w-80 max-w-full" />
      <Skeleton className="mt-3 h-5 w-96 max-w-full" />
    </Busy>
  );
}

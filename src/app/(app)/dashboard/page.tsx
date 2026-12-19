import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/components/app/dashboard";
import { DashboardSkeleton } from "@/components/app/skeletons";
import { Delayed } from "@/lib/demo";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Delayed ms={450}>
        <Dashboard />
      </Delayed>
    </Suspense>
  );
}

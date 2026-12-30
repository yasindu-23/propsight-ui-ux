import type { Metadata } from "next";
import { Suspense } from "react";
import { PropertyPage } from "@/components/app/property";
import { PageSkeleton } from "@/components/app/skeletons";

export const metadata: Metadata = { title: "Property" };

/** One property section per page, as on staging: /properties/{id}/compliance, /properties/{id}/documents… */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PropertyPage />
    </Suspense>
  );
}

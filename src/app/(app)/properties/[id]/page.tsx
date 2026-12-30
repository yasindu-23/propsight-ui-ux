import type { Metadata } from "next";
import { Suspense } from "react";
import { PROPERTY_ID } from "@/lib/constants";
import { PropertyPage } from "@/components/app/property";
import { PageSkeleton } from "@/components/app/skeletons";

export const metadata: Metadata = { title: "Property" };

export function generateStaticParams() {
  return [{ id: PROPERTY_ID }];
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PropertyPage />
    </Suspense>
  );
}

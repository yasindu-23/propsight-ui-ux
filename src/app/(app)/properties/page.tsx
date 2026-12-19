import type { Metadata } from "next";
import { Suspense } from "react";
import { PropertiesPage } from "@/components/app/property";
import { PageSkeleton } from "@/components/app/skeletons";
import { Delayed } from "@/lib/demo";

export const metadata: Metadata = { title: "Properties" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Delayed ms={400}>
        <PropertiesPage />
      </Delayed>
    </Suspense>
  );
}

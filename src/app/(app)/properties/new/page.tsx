import type { Metadata } from "next";
import { AddPropertyPage } from "@/components/app/property";

export const metadata: Metadata = { title: "Add a property" };

export default function Page() {
  return <AddPropertyPage />;
}

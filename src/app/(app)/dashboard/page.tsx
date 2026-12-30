import type { Metadata } from "next";
import { Dashboard } from "@/components/app/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

/** Owner: the dashboard opens straight away (no demo loading delay). */
export default function Page() {
  return <Dashboard />;
}

import type { Metadata } from "next";
import { AlertsPage } from "@/components/app/pages/alerts";

export const metadata: Metadata = { title: "Alerts" };

export default function Page() {
  return <AlertsPage />;
}

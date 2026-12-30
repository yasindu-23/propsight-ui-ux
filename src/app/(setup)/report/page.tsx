import type { Metadata } from "next";
import { ReportPage } from "@/components/app/report-page";

export const metadata: Metadata = { title: "Your AI report" };

export default function Page() {
  return <ReportPage />;
}

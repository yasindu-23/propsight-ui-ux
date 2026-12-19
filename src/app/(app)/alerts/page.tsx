import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "Alerts" };

export default function Page() {
  return <ComingSoon title="Alerts" art="feature-tasks" text="Renewals, reminders and area news will collect here. For now, everything that needs you is on the dashboard under Needs your attention." />;
}

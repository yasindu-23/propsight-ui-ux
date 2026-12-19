import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "Tasks" };

export default function Page() {
  return <ComingSoon title="Tasks" art="feature-tasks" text="In the full app you can sort, assign and sync every task with your calendar. For now, your open tasks are on the dashboard and the property page." />;
}

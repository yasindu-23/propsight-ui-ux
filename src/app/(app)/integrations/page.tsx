import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "Integrations" };

export default function Page() {
  return <ComingSoon title="Integrations" art="step-connect" text="Manage Gmail, Outlook, Google Drive, calendars, Xero and QuickBooks here. You can connect them now from setup step 9." />;
}

import type { Metadata } from "next";
import { SetupDone } from "@/components/app/setup-done";

export const metadata: Metadata = { title: "You're all set" };

export default function Page() {
  return <SetupDone />;
}

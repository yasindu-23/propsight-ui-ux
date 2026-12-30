import type { Metadata } from "next";
import { HelpPage } from "@/components/app/pages/help";

export const metadata: Metadata = { title: "Help" };

export default function Page() {
  return <HelpPage />;
}

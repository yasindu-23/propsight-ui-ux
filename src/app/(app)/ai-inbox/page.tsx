import type { Metadata } from "next";
import { AiInboxPage } from "@/components/app/pages/extra-pages";

export const metadata: Metadata = { title: "AI inbox" };

export default function Page() {
  return <AiInboxPage />;
}

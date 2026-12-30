import type { Metadata } from "next";
import { AssistantPage } from "@/components/app/pages/assistant";

export const metadata: Metadata = { title: "AI assistant" };

export default function Page() {
  return <AssistantPage />;
}

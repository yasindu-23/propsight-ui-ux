import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "AI assistant" };

export default function Page() {
  return <ComingSoon title="AI assistant" art="feature-ai" text="A full-page assistant for longer questions and research. You can already ask quick questions from the dashboard." />;
}

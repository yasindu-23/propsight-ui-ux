import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return <ComingSoon title="Messages" art="feature-collaboration" text="Chat with your agent, accountant or property manager in one place, instead of long email threads." />;
}

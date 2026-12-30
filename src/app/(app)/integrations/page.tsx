import type { Metadata } from "next";
import { Integrations } from "@/components/app/pages/integrations";

export const metadata: Metadata = { title: "Integrations" };

export default function Page() {
  return <Integrations />;
}

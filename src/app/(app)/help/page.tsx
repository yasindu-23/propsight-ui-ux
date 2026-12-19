import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "Help" };

export default function Page() {
  return <ComingSoon title="Help" art="why" text="Guides, a problem report form and a way to talk to our team will live here." />;
}

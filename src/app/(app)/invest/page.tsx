import type { Metadata } from "next";
import { InvestPage } from "@/components/app/pages/extra-pages";

export const metadata: Metadata = { title: "Invest" };

export default function Page() {
  return <InvestPage />;
}

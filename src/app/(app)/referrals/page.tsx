import type { Metadata } from "next";
import { ReferralsPage } from "@/components/app/pages/extra-pages";

export const metadata: Metadata = { title: "Invite a friend" };

export default function Page() {
  return <ReferralsPage />;
}

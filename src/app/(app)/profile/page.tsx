import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/property";

export const metadata: Metadata = { title: "Your profile" };

export default function Page() {
  return <ComingSoon title="Your profile" art="security" text="Change your name, phone, sign-in and notification settings here. For now, edit your profile from setup step 4." />;
}

"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ownRecords, update, useApp } from "@/lib/app-store";
import { INTRO_VIDEO } from "./welcome-dialog";

// The AI report (with its Three.js scene) loads only on this page.
const AiReportScreen = dynamic(() => import("./steps/ai-report").then((m) => m.AiReportScreen), { ssr: false });

/**
 * Owner (19 Dec 2026): "Finish setup" opens this full-screen page straight away. The AI animation plays first,
 * then the report; only "Go to dashboard" (or Esc) takes the user to the dashboard. The dashboard never shows
 * before the animation.
 */
export function ReportPage() {
  const s = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!s) return;
    if (!s.session) router.replace("/login");
    else if (!s.setupDone) router.replace(`/onboarding/${s.step}`);
  }, [s, router]);

  // A plain white screen while it loads, so nothing else flashes before the animation.
  if (!s || !s.session || !s.setupDone) return <div className="fixed inset-0 bg-white" />;

  return (
    <div className="fixed inset-0 bg-white">
      {/* The dashboard opens with this film: fetch it while the report is being read, so it starts at once. */}
      {s.intro === "video" ? <link rel="prefetch" as="video" href={INTRO_VIDEO} /> : null}
      <AiReportScreen
        s={ownRecords(s)}
        onClose={() => {
          update({ reportSeen: true });
          router.push("/dashboard");
        }}
      />
    </div>
  );
}

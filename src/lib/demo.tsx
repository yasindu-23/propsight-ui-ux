import { connection } from "next/server";

/**
 * Demo only: waits for the request, then pauses briefly so the route's
 * skeleton (the Suspense fallback) is visible during the presentation.
 */
export async function demoLatency(ms = 650) {
  await connection();
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Server component: renders children after the demo delay. Wrap it in <Suspense>. */
export async function Delayed({ ms = 650, children }: { ms?: number; children: React.ReactNode }) {
  await demoLatency(ms);
  return children;
}

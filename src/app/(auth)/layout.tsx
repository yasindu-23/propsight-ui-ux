import Link from "next/link";
import { Logo } from "@/components/logo";

/** Login & signup: one centred card on a fixed, full-screen white page. No side banner. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-sand/60">
      <header className="flex shrink-0 items-center justify-between px-5 py-3 sm:px-10">
        <Logo />
        <Link
          href="/"
          className="rounded-sm text-sm font-semibold text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Back to website
        </Link>
      </header>
      <main id="main" className="flex flex-1 justify-center px-5 py-2">
        <div className="my-auto w-full max-w-[440px] rounded-[1.25rem] border border-line bg-white p-6 sm:px-8 sm:py-7">
          {children}
        </div>
      </main>
    </div>
  );
}

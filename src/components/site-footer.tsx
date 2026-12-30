import Link from "next/link";
import { Logo } from "./logo";
import { brand, operator, pages, pillars, referral } from "@/content/site";
import { container } from "@/lib/ui";

const fLink = "inline-block py-1.5 text-[15px] text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-sm";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className={`${container} grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:py-14`}>
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-muted">
            The {brand.tagline}. Made for owners in {brand.markets}.
          </p>
          <a href={`mailto:${brand.salesEmail}`} className="mt-4 inline-block text-[15px] font-semibold text-ink hover:underline">
            {brand.salesEmail}
          </a>
        </div>
        <FooterCol title="Product" links={[{ href: "/features", label: "All features" }, ...pillars.map((p) => ({ href: `/features#${p.id}`, label: p.verb }))]} />
        <FooterCol title="Company" links={[pages.why, pages.how, pages.plans, { href: "/security", label: "Security & privacy" }, { href: "/demo", label: "Book a demo" }]} />
        <FooterCol
          title="Legal"
          links={[
            { href: "/privacy", label: "Privacy policy" },
            { href: "/terms", label: "Service agreement" },
            { href: "/security#subprocessors", label: "Subprocessors" },
          ]}
        />
      </div>
      <div className="border-t border-line">
        <div className={`${container} flex flex-col gap-2 py-6 text-sm text-muted sm:flex-row sm:justify-between`}>
          <p>© 2026 Propsights. {operator}</p>
          <p>{referral}.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="font-display text-base font-semibold text-ink">{title}</h2>
      <ul className="mt-3 space-y-1">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={fLink}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

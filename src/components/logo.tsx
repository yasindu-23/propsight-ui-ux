import Image from "next/image";
import Link from "next/link";
import logo from "../../public/brand/propsights-logo.png";

/** The real Propsights wordmark (house mark + "Prop" in ink + "sights" in gold), from the brand booklet. */
export function Logo({
  className = "",
  href = "/",
  size = "md",
  markOnPhone = false,
}: {
  className?: string;
  href?: string;
  size?: "sm" | "md";
  /** Phones show only the house mark, to make room (wizard top row). */
  markOnPhone?: boolean;
}) {
  return (
    <Link
      href={href}
      translate="no"
      className={`inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 ${className}`}
    >
      <span
        className={
          markOnPhone ? "max-sm:w-[25px] max-sm:overflow-hidden" : "contents"
        }
      >
        <Image
          src={logo}
          alt="Propsights"
          priority
          className={`${size === "sm" ? "h-6 w-auto" : "h-7 w-auto sm:h-8"} max-w-none`}
          sizes="180px"
        />
      </span>
    </Link>
  );
}

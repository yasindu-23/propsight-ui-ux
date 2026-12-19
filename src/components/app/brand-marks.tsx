import { integrationLogos } from "@/components/integration-logos";

/** Brand marks for the app (reuses the marketing logos, adds the two calendars). */
function CalendarMark({ color, letter }: { color: string; letter: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
      <rect x="3" y="5" width="26" height="24" rx="4" fill="#fff" stroke={color} strokeWidth="2" />
      <rect x="3" y="5" width="26" height="7" rx="3" fill={color} />
      <rect x="9" y="2.5" width="2.5" height="6" rx="1.2" fill={color} />
      <rect x="20.5" y="2.5" width="2.5" height="6" rx="1.2" fill={color} />
      <text x="16" y="25" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill={color}>
        {letter}
      </text>
    </svg>
  );
}

export function BrandMark({ name }: { name: string }) {
  if (name === "Google Calendar") return <CalendarMark color="#1A73E8" letter="31" />;
  if (name === "Outlook Calendar") return <CalendarMark color="#0078D4" letter="31" />;
  const found = integrationLogos.find((l) => l.name === name);
  return found ? <>{found.svg}</> : <span className="size-8 rounded-md bg-card" />;
}

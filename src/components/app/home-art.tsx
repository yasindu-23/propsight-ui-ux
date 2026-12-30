/** The house under the arch from the landing page's hero, drawn small for the signed-in app (no cards, no motion). */
export function HomeArt({ className }: { className?: string }) {
  const INK = "var(--ink)";
  const GOLD = "var(--gold)";
  const PEACH = "var(--peach)";
  return (
    <svg viewBox="86 44 440 376" className={className} fill="none" aria-hidden="true">
      <path d="M112 402V236a168 168 0 0 1 336 0v166Z" fill={PEACH} fillOpacity=".6" />
      <path d="M94 402V236a186 186 0 0 1 372 0" stroke={GOLD} strokeOpacity=".45" strokeWidth="1.5" />
      <circle cx="420" cy="112" r="30" fill={GOLD} />
      <ellipse cx="290" cy="402" rx="230" ry="15" fill={PEACH} />
      <path d="M462 400v-74M462 360l-14-12M462 348l12-10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="462" cy="314" r="36" fill={GOLD} fillOpacity=".4" />
      <circle cx="448" cy="300" r="18" fill="#fff" fillOpacity=".45" />
      <path d="M324 180h30v8h-4v58h-22v-58h-4Z" fill={INK} />
      <rect x="186" y="262" width="188" height="140" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M166 274 280 170l114 104Z" fill={INK} />
      <rect x="166" y="270" width="228" height="6" fill={GOLD} />
      <circle cx="280" cy="234" r="13" fill={GOLD} />
      <g fill={GOLD} stroke={INK} strokeWidth="2.5">
        <path d="M204 298h44v38h-44ZM312 298h44v38h-44Z" />
        <path d="M226 298v38M204 317h44M334 298v38M312 317h44" strokeWidth="1.5" />
      </g>
      <path d="M262 402v-58a18 18 0 0 1 36 0v58Z" fill={GOLD} />
      <circle cx="290" cy="376" r="2.6" fill={INK} />
    </svg>
  );
}

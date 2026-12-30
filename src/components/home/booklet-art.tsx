/*
 * The quarterly area booklet, drawn for the web (20 Dec 2026). Not a screenshot: a small made-for-web
 * picture of the cover and the "at a glance" page of the example issue in `documents/predic report ui/`.
 * Brand rules: Lora 500 for the suburb, Inter 400/500, no bold, 6px corners, gold only for the rule,
 * the badge and the stat bars. Sizes are in em so the whole spread scales from one font size.
 */
const glance = [
  { label: "Median house price", value: "$1.126M", change: "−8.1% this year" },
  { label: "Median house rent", value: "$1,100/wk", change: "−5% this year" },
  { label: "Vacancy rate", value: "7.6%" },
];

const page = "absolute top-1/2 aspect-[210/297] h-full overflow-hidden rounded-[var(--radius)] border border-line shadow-[0_10px_30px_-12px_rgba(27,31,38,0.25)]";

export function BookletArt() {
  return (
    <div aria-hidden="true" className="relative h-full w-full text-[6.4px] sm:text-[7.4px]">
      {/* Cover, behind and to the left. */}
      <div className={`${page} left-1/2 -translate-x-[92%] -translate-y-1/2 -rotate-[5deg] bg-[#fbf7f0] p-[1.6em]`}>
        <p className="text-[0.95em] tracking-wide text-muted">Quarterly property insights</p>
        <p className="mt-[3.2em] text-[0.95em] text-gold-text">Your suburb this quarter</p>
        <p className="font-display text-[2.9em] font-medium leading-none text-ink">Bringelly</p>
        <p className="mt-[0.4em] text-[1.1em] text-ink">NSW 2556</p>
        <span className="mt-[1.4em] block h-[0.45em] w-[4.5em] bg-gold" />
        <p className="mt-[1.2em] font-display text-[1.45em] italic leading-tight text-ink">Life on the airport&rsquo;s doorstep</p>
        <div className="absolute bottom-[1.6em] left-[1.6em] rounded-[3px] bg-gold px-[0.9em] py-[0.7em] text-ink">
          <p className="text-[1.7em] font-medium leading-none">$1.126M</p>
          <p className="mt-[0.4em] text-[0.85em]">Median house price</p>
        </div>
      </div>

      {/* "At a glance" page, in front and to the right. */}
      <div className={`${page} left-1/2 -translate-x-[18%] -translate-y-[48%] rotate-[3deg] bg-white p-[1.6em]`}>
        <p className="text-[0.95em] text-gold-text">From the editor</p>
        <p className="mt-[0.3em] font-display text-[1.6em] font-medium leading-tight text-ink">Welcome to your first issue</p>
        <span className="mt-[0.7em] block h-[0.3em] w-[80%] rounded-[2px] bg-line" />
        <p className="mt-[1.3em] text-[0.95em] text-gold-text">This quarter at a glance</p>
        <ul className="mt-[0.5em] space-y-[0.45em]">
          {glance.map((s) => (
            <li key={s.label} className="border-l-[0.4em] border-gold bg-[#f7f6f3] px-[0.8em] py-[0.4em]">
              <p className="text-[0.85em] text-muted">{s.label}</p>
              <p className="text-[1.45em] font-medium leading-tight text-ink">{s.value}</p>
              {s.change && <p className="text-[0.85em] text-ink">{s.change}</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

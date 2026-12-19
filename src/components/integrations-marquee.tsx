import { integrationLogos } from "./integration-logos";

/** Moving integrations bar. Pauses on hover; static under reduced motion. */
export function IntegrationsMarquee() {
  const group = (hidden: boolean) => (
    <ul className="marquee-group" aria-hidden={hidden || undefined}>
      {integrationLogos.map((l) => (
        <li key={l.name} className="flex shrink-0 items-center gap-3">
          {l.svg}
          <span className="leading-tight">
            <span translate="no" className="block font-display text-lg font-semibold text-ink">
              {l.name}
            </span>
            <span className="block text-sm text-muted">{l.kind}</span>
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby="integrations-heading" className="border-y border-line bg-white py-10">
      <h2 id="integrations-heading" className="mb-7 text-center font-sans text-[15px] font-semibold tracking-normal text-gold-text">
        Connects with the tools you already use
      </h2>
      <div className="marquee">
        <div className="marquee-track">
          {group(false)}
          {group(true)}
        </div>
      </div>
    </section>
  );
}

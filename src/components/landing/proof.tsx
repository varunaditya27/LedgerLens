import { CountUp } from "@/components/motion/count-up";
import { Reveal, Split } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { headline } from "@/lib/experiments";

/** Three results from the engine, computed when the site is built. */
export function Proof() {
  const h = headline();
  const items = [
    { to: h.gain, kind: "plus1" as const, unit: "points", text: `more true pairs found than greedy matching, with ${Math.round(h.at * 100)}% lookalike payments`, color: "var(--color-matched)", offset: "lg:mt-0" },
    { to: h.certainWorst, kind: "pct1" as const, unit: "", text: "accuracy of the pairs marked certain, in the worst case tested", color: "var(--color-ink)", offset: "lg:mt-24" },
    { to: h.flagged, kind: "pct0" as const, unit: "", text: "of pairs sent to a person in that same hardest case", color: "var(--color-unsure)", offset: "lg:mt-48" },
  ];
  return (
    <section className="container mt-[var(--section-gap)]">
      <Split text="Measured, not claimed." className="text-[length:var(--text-display)] font-extrabold uppercase leading-[0.88] tracking-[var(--tracking-display)]" />
      <div className="mt-16 grid gap-14 lg:grid-cols-3 lg:gap-10">
        {items.map((it, i) => (
          <Reveal key={it.text} i={i * 2} className={it.offset}>
            <div className="numeral text-[clamp(5.5rem,11vw,11rem)]" style={{ color: it.color }}>
              <CountUp to={it.to} kind={it.kind} />
              {it.unit && <span className="ml-2 text-[0.3em] text-muted">{it.unit}</span>}
            </div>
            <p className="mt-5 max-w-[28ch] text-[length:var(--text-lg)] text-ink-2">{it.text}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-20 flex flex-wrap items-center gap-6">
        <ButtonLink href="/lab">Run the experiments yourself</ButtonLink>
        <p className="label max-w-[52ch]">Simulated days, three seeds of 2,000 payments each, every reference lost. The bank file is shuffled, as real ones often are.</p>
      </Reveal>
    </section>
  );
}

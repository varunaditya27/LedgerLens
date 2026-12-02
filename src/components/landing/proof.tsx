import { CountUp } from "@/components/motion/count-up";
import { Reveal, Split } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { headline } from "@/lib/experiments";

/** Three results from the engine, computed when the site is built, each on its own slip. */
export function Proof() {
  const h = headline();
  const items = [
    { to: h.gain, kind: "plus1" as const, unit: "points", text: `more true pairs found than greedy matching, on days when ${Math.round(h.at * 100)}% of payments look alike.`, color: "var(--color-matched)", cls: "tilt-l", offset: "" },
    { to: h.certainWorst, kind: "pct1" as const, unit: "", text: "of the pairs marked certain were right, even in the worst case we tested.", color: "var(--color-ink)", cls: "tilt-r", offset: "lg:mt-20" },
    { to: h.flagged, kind: "pct0" as const, unit: "", text: "of pairs were handed to a person for a check on that hardest day.", color: "var(--color-unsure)", cls: "tilt-l", offset: "lg:mt-40" },
  ];
  return (
    <section className="container mt-[var(--section-gap)]">
      <Split text="Tested against a {hidden answer key}" className="max-w-[16ch] text-[length:var(--text-display)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]" />
      <div className="mt-16 grid gap-12 lg:grid-cols-3 lg:gap-10">
        {items.map((it, i) => (
          <Reveal key={it.text} i={i * 2} className={it.offset}>
            <div className={`slip ${it.cls} px-8 pt-10`} style={{ borderTop: `8px solid ${it.color}` }}>
              <p className="numeral text-[clamp(5rem,9vw,9rem)] text-ink" style={{ color: it.color === "var(--color-ink)" ? undefined : "var(--color-slip-ink)" }}>
                <CountUp to={it.to} kind={it.kind} />
                {it.unit && <span className="ml-2 text-[0.3em] text-muted">{it.unit}</span>}
              </p>
              <p className="mt-6 max-w-[26ch] text-[length:var(--text-lg)] text-ink-2">{it.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-20 flex flex-wrap items-center gap-x-10 gap-y-6">
        <ButtonLink href="/lab">Rerun the experiments</ButtonLink>
        <p className="max-w-[56ch] text-ink-2">These are simulated days: three runs of 2,000 payments each, with every reference id removed and the bank’s file shuffled. The experiments page repeats them in your browser.</p>
      </Reveal>
    </section>
  );
}

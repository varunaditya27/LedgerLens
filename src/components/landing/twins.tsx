import { Reveal, Split } from "@/components/motion/reveal";

const A = (y1: number, y2: number) => `M300 ${y1} C 450 ${y1}, 450 ${y2}, 600 ${y2}`;

/** Two identical payments, two identical records: both pairings are valid, so the page shows both, alternating. */
export function Twins() {
  return (
    <section className="container mt-[var(--section-gap)] grid items-center gap-12 lg:grid-cols-[5fr_7fr]">
      <div>
        <Split text="Some answers are coin flips." className="text-[length:var(--text-display)] font-extrabold uppercase leading-[0.88] tracking-[var(--tracking-display)]" />
        <Reveal i={3} className="mt-8 max-w-[38ch] text-[length:var(--text-lead)] text-ink-2">
          Two identical payments and two identical records can pair either way. LedgerLens marks those pairs for a person to confirm.
        </Reveal>
      </div>
      <Reveal i={2}>
        <svg viewBox="0 0 900 260" className="w-full" role="img" aria-label="Two payments and two records with strands that alternate between two equally valid pairings">
          <g fill="none" strokeWidth={7} strokeLinecap="round" stroke="var(--color-unsure)">
            <g className="twin-a">
              <path d={A(70, 70)} />
              <path d={A(190, 190)} />
            </g>
            <g className="twin-b">
              <path d={A(70, 190)} />
              <path d={A(190, 70)} />
            </g>
          </g>
          {[70, 190].map((y) => (
            <g key={y}>
              <rect x={60} y={y - 36} width={240} height={72} fill="var(--color-paper-2)" stroke="var(--color-rule)" />
              <rect x={292} y={y - 36} width={8} height={72} fill="var(--color-unsure)" />
              <rect x={600} y={y - 36} width={240} height={72} fill="var(--color-paper-2)" stroke="var(--color-rule)" />
              <rect x={600} y={y - 36} width={8} height={72} fill="var(--color-unsure)" />
              <text x={80} y={y - 2} className="figure" fontSize={22} fill="var(--color-ink)">₹500.00</text>
              <text x={80} y={y + 24} className="figure" fontSize={15} fill="var(--color-muted)">10:00</text>
              <text x={626} y={y - 2} className="figure" fontSize={22} fill="var(--color-ink)">₹500.00</text>
              <text x={626} y={y + 24} className="figure" fontSize={15} fill="var(--color-muted)">10:01</text>
            </g>
          ))}
        </svg>
      </Reveal>
    </section>
  );
}
